package envios;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;

public class Registrar {

    public static int registrar(DatosEnvio d) throws SQLException {

        d.comprobar();

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                pedidos.CambiarEstado.bloquear(c);
                Relaciones.comprobar(c, d, 0);

                int id;

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.envio (
                        envio_id, pedido_id, direccion_id,
                        empleado_id, costo_envio, fecha_salida,
                        fecha_entrega_real, notas, latitud, longitud
                    ) VALUES (
                        (SELECT COALESCE(MAX(envio_id), 0) + 1
                         FROM vanabby.envio),
                        ?, ?, ?, ?, ?, ?, ?, ?, ?
                    )
                    RETURNING envio_id
                    """)) {

                    d.parametros(p);

                    try (ResultSet r = p.executeQuery()) {
                        r.next();
                        id = r.getInt(1);
                    }
                }

                Sincronizar.pedido(c, d.pedido_id(),
                    d.fecha(d.fecha_salida()),
                    d.fecha(d.fecha_entrega_real()));

                Sincronizar.venta(c, d.pedido_id(),
                    BigDecimal.ZERO, d.costo_envio());

                c.commit();
                return id;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}

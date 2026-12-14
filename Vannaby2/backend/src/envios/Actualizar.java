package envios;

import database.Conexion;
import java.sql.*;

public class Actualizar {

    public static void actualizar(int id, DatosEnvio d)
        throws SQLException {

        d.comprobar();

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                pedidos.CambiarEstado.bloquear(c);
                var actual = Relaciones.obtener(c, id);

                if (actual.pedido() != d.pedido_id())
                    throw new IllegalStateException(
                        "No se puede reasignar el envio a otro pedido"
                    );

                Relaciones.comprobar(c, d, id);

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.envio
                    SET pedido_id = ?, direccion_id = ?,
                        empleado_id = ?, costo_envio = ?,
                        fecha_salida = ?, fecha_entrega_real = ?,
                        notas = ?, latitud = ?, longitud = ?
                    WHERE envio_id = ?
                    """)) {

                    d.parametros(p);
                    p.setInt(10, id);
                    p.executeUpdate();
                }

                Sincronizar.pedido(c, d.pedido_id(),
                    d.fecha(d.fecha_salida()),
                    d.fecha(d.fecha_entrega_real()));

                Sincronizar.venta(c, d.pedido_id(),
                    actual.costo(), d.costo_envio());

                c.commit();

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}

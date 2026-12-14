package pedidos;

import database.Conexion;
import java.sql.*;

public class Registrar {

    public static Pedido registrar(DatosPedido datos) throws SQLException {

        datos.comprobar();

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                Disponibilidad.exigir(c, 0, datos);
                int id;

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.pedido (
                        pedido_id, cliente_id, empleado_id,
                        estado_pedido_id, prioridad_id,
                        fecha_pedido, fecha_entrega_programada, extras
                    ) VALUES (
                        (SELECT COALESCE(MAX(pedido_id), 0) + 1
                         FROM vanabby.pedido),
                        ?, 1, 1, ?, LOCALTIMESTAMP, ?, ?
                    )
                    RETURNING pedido_id
                    """)) {

                    p.setInt(1, datos.clienteId());
                    p.setInt(2, datos.prioridadId());
                    p.setTimestamp(3, datos.fecha());
                    p.setString(4, datos.extras());

                    try (ResultSet r = p.executeQuery()) {
                        r.next();
                        id = r.getInt(1);
                    }
                }

                var envio = pedidos.envios.Guardar.guardar(c, id, datos);
                pedidos.ventas.Guardar.guardar(c, id, datos, envio);

                Pedido resultado = Consultar.uno(c, id);
                PagoUrgente.registrar(c, resultado.ventaId(), datos);
                c.commit();

                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}

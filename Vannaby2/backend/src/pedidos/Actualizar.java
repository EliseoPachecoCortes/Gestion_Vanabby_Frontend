package pedidos;

import database.Conexion;
import java.sql.*;

public class Actualizar {

    public static Pedido actualizar(int id, DatosPedido datos)
        throws SQLException {

        datos.comprobar();

        if (datos.prioridadId() == 4)
            throw new IllegalStateException(
                "Liquida el pedido desde Pagos antes de cambiarlo a Urgente."
            );

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                Disponibilidad.exigir(c, id, datos);
                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.pedido
                    SET cliente_id = ?, prioridad_id = ?,
                        fecha_entrega_programada = ?, extras = ?
                    WHERE pedido_id = ? AND estado_pedido_id NOT IN (6, 7)
                    """)) {

                    p.setInt(1, datos.clienteId());
                    p.setInt(2, datos.prioridadId());
                    p.setTimestamp(3, datos.fecha());
                    p.setString(4, datos.extras());
                    p.setInt(5, id);

                    if (p.executeUpdate() == 0)
                        throw new IllegalStateException(
                            "El pedido no puede actualizarse"
                        );
                }

                var envio = pedidos.envios.Guardar.guardar(c, id, datos);
                pedidos.ventas.Guardar.guardar(c, id, datos, envio);

                Pedido resultado = Consultar.uno(c, id);
                c.commit();

                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}

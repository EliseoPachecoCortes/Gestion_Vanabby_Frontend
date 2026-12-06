package pedidos.ventas;

import pedidos.DatosPedido;
import java.sql.*;
import java.math.BigDecimal;

public class Guardar {

    public static void guardar(
        Connection c, int pedidoId, DatosPedido datos,
        BigDecimal costoEnvio
    ) throws SQLException {

        int ventaId = 0;

        try (PreparedStatement p = c.prepareStatement("""
            SELECT venta_id, estado_venta_id
            FROM vanabby.venta
            WHERE pedido_id = ?
            FOR UPDATE
            """)) {

            p.setInt(1, pedidoId);

            try (ResultSet r = p.executeQuery()) {
                if (r.next()) {
                    ventaId = r.getInt("venta_id");

                    if (r.getInt("estado_venta_id") != 1)
                        throw new IllegalStateException(
                            "La venta asociada no esta pendiente"
                        );

                    if (r.next())
                        throw new IllegalStateException(
                            "El pedido tiene varias ventas asociadas"
                        );
                }
            }
        }

        if (ventaId == 0) {
            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.venta (
                    venta_id, pedido_id, cliente_id, empleado_id,
                    estado_venta_id, fecha_venta,
                    fecha_entrega_programada, total
                )
                SELECT
                    (SELECT COALESCE(MAX(venta_id), 0) + 1
                     FROM vanabby.venta),
                    pedido_id, cliente_id, empleado_id,
                    1, LOCALTIMESTAMP, fecha_entrega_programada, 0
                FROM vanabby.pedido
                WHERE pedido_id = ?
                RETURNING venta_id
                """)) {

                p.setInt(1, pedidoId);

                try (ResultSet r = p.executeQuery()) {
                    r.next();
                    ventaId = r.getInt(1);
                }
            }
        }

        BigDecimal total = GuardarDetalles.guardar(
            c, ventaId, datos.detalles()
        ).add(costoEnvio);

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.venta
            SET cliente_id = ?, fecha_entrega_programada = ?, total = ?
            WHERE venta_id = ?
            """)) {

            p.setInt(1, datos.clienteId());
            p.setTimestamp(2, datos.fecha());
            p.setBigDecimal(3, total);
            p.setInt(4, ventaId);
            p.executeUpdate();
        }
    }
}

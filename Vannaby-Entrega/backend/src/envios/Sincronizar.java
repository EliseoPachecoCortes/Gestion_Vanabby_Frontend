package envios;

import java.sql.*;
import java.math.BigDecimal;

public class Sincronizar {

    public static void pedido(
        Connection c, int id, Timestamp salida, Timestamp entrega
    ) throws SQLException {

        int estado = entrega != null ? 6 : salida != null ? 5 : 0;

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.pedido
            SET estado_pedido_id = CASE
                WHEN ? <> 0 THEN ?
                WHEN estado_pedido_id IN (5, 6) THEN 4
                ELSE estado_pedido_id
            END
            WHERE pedido_id = ? AND estado_pedido_id <> 7
            """)) {

            p.setInt(1, estado);
            p.setInt(2, estado);
            p.setInt(3, id);

            if (p.executeUpdate() == 0)
                throw new IllegalStateException("Pedido no disponible");
        }
    }

    public static void venta(
        Connection c, int pedidoId,
        BigDecimal anterior, BigDecimal nuevo
    ) throws SQLException {

        if (anterior == null) anterior = BigDecimal.ZERO;

        if (anterior.compareTo(nuevo) == 0) return;

        try (PreparedStatement p = c.prepareStatement("""
            SELECT 1 FROM vanabby.venta
            WHERE pedido_id = ?
              AND estado_venta_id IS DISTINCT FROM 1
            """)) {

            p.setInt(1, pedidoId);

            try (ResultSet r = p.executeQuery()) {
                if (r.next())
                    throw new IllegalStateException(
                        "No se puede cambiar el costo de una venta no pendiente"
                    );
            }
        }

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.venta v
            SET total = COALESCE((
                SELECT SUM(d.subtotal)
                FROM vanabby.detalle_venta d
                WHERE d.venta_id = v.venta_id
            ), 0) + ?
            WHERE v.pedido_id = ? AND v.estado_venta_id = 1
            """)) {

            p.setBigDecimal(1, nuevo);
            p.setInt(2, pedidoId);
            p.executeUpdate();
        }
    }
}

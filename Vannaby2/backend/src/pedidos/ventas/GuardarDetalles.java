package pedidos.ventas;

import pedidos.Detalle;
import java.sql.*;
import java.math.BigDecimal;
import java.util.List;

public class GuardarDetalles {

    public static BigDecimal guardar(
        Connection c, int ventaId, List<Detalle> detalles
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            DELETE FROM vanabby.detalle_venta WHERE venta_id = ?
            """)) {
            p.setInt(1, ventaId);
            p.executeUpdate();
        }

        BigDecimal total = BigDecimal.ZERO;

        for (Detalle d : detalles) {
            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.detalle_venta (
                    detalle_venta_id, venta_id, producto_id,
                    cantidad, precio_unitario, subtotal
                )
                SELECT
                    (SELECT COALESCE(MAX(detalle_venta_id), 0) + 1
                     FROM vanabby.detalle_venta),
                    ?, producto_id, ?, precio, precio * ?
                FROM vanabby.producto
                WHERE producto_id = ?
                RETURNING subtotal
                """)) {

                p.setInt(1, ventaId);
                p.setInt(2, d.cantidad());
                p.setInt(3, d.cantidad());
                p.setInt(4, d.productoId());

                try (ResultSet r = p.executeQuery()) {
                    if (!r.next())
                        throw new IllegalArgumentException(
                            "Producto no encontrado"
                        );

                    total = total.add(r.getBigDecimal(1));
                }
            }
        }

        return total;
    }
}

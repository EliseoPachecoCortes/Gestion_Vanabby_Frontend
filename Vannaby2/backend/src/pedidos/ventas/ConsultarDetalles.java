package pedidos.ventas;

import pedidos.Detalle;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ConsultarDetalles {

    public static List<Detalle> consultar(Connection c, Integer ventaId)
        throws SQLException {

        List<Detalle> detalles = new ArrayList<>();

        if (ventaId == null) return detalles;

        try (PreparedStatement p = c.prepareStatement("""
            SELECT producto_id, cantidad, precio_unitario
            FROM vanabby.detalle_venta
            WHERE venta_id = ?
            ORDER BY detalle_venta_id
            """)) {

            p.setInt(1, ventaId);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    detalles.add(new Detalle(
                        r.getInt("producto_id"),
                        r.getInt("cantidad"),
                        r.getBigDecimal("precio_unitario")
                    ));
                }
            }
        }

        return detalles;
    }
}

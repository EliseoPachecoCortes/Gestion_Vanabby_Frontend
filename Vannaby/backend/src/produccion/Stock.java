package produccion;

import java.sql.*;

public class Stock {

    public static void incrementar(
        Connection c, int productoId, int unidades
    ) throws SQLException {

        int modificados;

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.inventario_producto
            SET stock_disponible = stock_disponible + ?,
                actualizado_en = LOCALTIMESTAMP
            WHERE producto_id = ?
            """)) {

            p.setInt(1, unidades);
            p.setInt(2, productoId);
            modificados = p.executeUpdate();
        }

        if (modificados > 1)
            throw new IllegalStateException("Inventario duplicado");

        if (modificados == 0) {
            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.inventario_producto (
                    inv_producto_id, producto_id,
                    stock_disponible, stock_minimo, actualizado_en
                ) VALUES (
                    (SELECT COALESCE(MAX(inv_producto_id), 0) + 1
                     FROM vanabby.inventario_producto),
                    ?, ?, 0, LOCALTIMESTAMP
                )
                """)) {

                p.setInt(1, productoId);
                p.setInt(2, unidades);
                p.executeUpdate();
            }
        }
    }
}

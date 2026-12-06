package almacen;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;


public class Consultar {

    public static List<Ingrediente> consultar() throws SQLException {
        try (Connection c = Conexion.conectar()) {
            return consultar(c, null);
        }
    }

    static List<Ingrediente> consultar(Connection c, Integer id)
        throws SQLException {

        String sql = """
            SELECT i.ingrediente_id, i.nombre, i.unidad_medida_id,
                   i.costo_por_unidad, i.categoria, i.stock_minimo,
                   COALESCE(SUM(l.cantidad), 0) AS existencia,
                   MIN(l.fecha_caducidad) AS caducidad
            FROM vanabby.ingrediente i
            LEFT JOIN vanabby.lote_inventario l
                ON i.ingrediente_id = l.ingrediente_id
            """
            + (id == null ? "" : " WHERE i.ingrediente_id = ? ")
            + " GROUP BY i.ingrediente_id ORDER BY i.ingrediente_id";

        List<Ingrediente> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement(sql)) {
            if (id != null) p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    lista.add(new Ingrediente(
                        r.getInt("ingrediente_id"),
                        r.getString("nombre"),
                        r.getInt("unidad_medida_id"),
                        r.getBigDecimal("costo_por_unidad"),
                        r.getString("categoria"),
                        r.getBigDecimal("stock_minimo"),
                        r.getBigDecimal("existencia"),
                        r.getString("caducidad")
                    ));
                }
            }
        }

        return lista;
    }
}

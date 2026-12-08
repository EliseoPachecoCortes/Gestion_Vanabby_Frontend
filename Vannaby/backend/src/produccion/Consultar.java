package produccion;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public static List<Producto> listar() throws SQLException {
        List<Producto> productos = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT p.producto_id, p.nombre,
                        r.receta_id, r.rendimiento,
                        r.tiempo_estimado_min
                 FROM vanabby.producto p
                 LEFT JOIN vanabby.receta r
                     ON r.producto_id = p.producto_id
                     AND r.receta_id = (
                         SELECT MAX(rv.receta_id)
                         FROM vanabby.receta rv
                         WHERE rv.producto_id = p.producto_id
                     )
                 ORDER BY p.producto_id
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                Integer receta = r.getObject("receta_id", Integer.class);

                productos.add(new Producto(
                    r.getInt("producto_id"),
                    r.getString("nombre"),
                    receta,
                    r.getObject("rendimiento", Integer.class),
                    r.getObject("tiempo_estimado_min", Integer.class),
                    receta == null ? List.of() : ingredientes(c, receta),
                    receta == null ? List.of() : pasos(c, receta)
                ));
            }
        }

        return productos;
    }

    private static List<Producto.Insumo> ingredientes(
        Connection c, int receta
    ) throws SQLException {

        List<Producto.Insumo> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT i.ingrediente_id, i.nombre, u.simbolo,
                   ri.cantidad,
                   COALESCE((
                       SELECT SUM(l.cantidad)
                       FROM vanabby.lote_inventario l
                       WHERE l.ingrediente_id = i.ingrediente_id
                         AND l.unidad_medida_id = i.unidad_medida_id
                         AND l.cantidad > 0
                         AND (l.fecha_caducidad IS NULL
                              OR l.fecha_caducidad >= CURRENT_DATE)
                   ), 0) AS vigente
            FROM vanabby.receta_ingrediente ri
            JOIN vanabby.ingrediente i
                ON i.ingrediente_id = ri.ingrediente_id
            JOIN vanabby.unidad_medida u
                ON u.unidad_medida_id = i.unidad_medida_id
            WHERE ri.receta_id = ?
            ORDER BY i.ingrediente_id
            """)) {

            p.setInt(1, receta);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    lista.add(new Producto.Insumo(
                        r.getInt("ingrediente_id"),
                        r.getString("nombre"),
                        r.getString("simbolo"),
                        r.getBigDecimal("cantidad"),
                        r.getBigDecimal("vigente")
                    ));
                }
            }
        }

        return lista;
    }

    private static List<String> pasos(
        Connection c, int receta
    ) throws SQLException {

        List<String> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT descripcion
            FROM vanabby.paso_receta
            WHERE receta_id = ?
            ORDER BY numero_paso
            """)) {

            p.setInt(1, receta);

            try (ResultSet r = p.executeQuery()) {
                while (r.next())
                    lista.add(r.getString("descripcion"));
            }
        }

        return lista;
    }
}

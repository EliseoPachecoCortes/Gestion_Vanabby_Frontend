package productos;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class Consultar {
    private static final String SQL = """
        SELECT
            p.producto_id, p.sku, p.nombre, p.descripcion, p.categoria_id,
            c.nombre_categoria, p.precio, p.tiempo_preparacion_min,
            p.imagen, p.creado_en, i.inv_producto_id, i.stock_disponible,
            i.stock_minimo, i.actualizado_en
        FROM producto p
        LEFT JOIN categoria c ON c.categoria_id = p.categoria_id
        LEFT JOIN inventario_producto i ON i.producto_id = p.producto_id
        ORDER BY p.producto_id
        """;

    private Consultar() {}

    public static List<Producto> todos() throws SQLException {
        List<Producto> productos = new ArrayList<>();
        Set<Integer> identificadores = new HashSet<>();
        try (Connection conexion = Conexion.conectar();
             PreparedStatement consulta = conexion.prepareStatement(SQL);
             ResultSet filas = consulta.executeQuery()) {
            while (filas.next()) {
                int productoId = filas.getInt("producto_id");
                if (!identificadores.add(productoId))
                    throw new Validaciones.Conflicto(
                        "El producto " + productoId + " tiene inventarios duplicados");
                productos.add(new Producto(
                    productoId,
                    filas.getString("sku"),
                    filas.getString("nombre"),
                    filas.getString("descripcion"),
                    enteroNulo(filas, "categoria_id"),
                    filas.getString("nombre_categoria"),
                    filas.getBigDecimal("precio"),
                    enteroNulo(filas, "tiempo_preparacion_min"),
                    filas.getString("imagen"),
                    filas.getObject("creado_en", java.time.LocalDateTime.class),
                    enteroNulo(filas, "inv_producto_id"),
                    enteroNulo(filas, "stock_disponible"),
                    enteroNulo(filas, "stock_minimo"),
                    filas.getObject("actualizado_en", java.time.LocalDateTime.class)
                ));
            }
        }
        return productos;
    }

    static boolean existeProducto(Connection conexion, int productoId) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(
            "SELECT 1 FROM producto WHERE producto_id = ?")) {
            consulta.setInt(1, productoId);
            try (ResultSet fila = consulta.executeQuery()) { return fila.next(); }
        }
    }

    static boolean existeCategoria(Connection conexion, int categoriaId) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(
            "SELECT 1 FROM categoria WHERE categoria_id = ?")) {
            consulta.setInt(1, categoriaId);
            try (ResultSet fila = consulta.executeQuery()) { return fila.next(); }
        }
    }

    static boolean existeSku(Connection conexion, String sku, Integer excepto) throws SQLException {
        String sql = excepto == null
            ? "SELECT 1 FROM producto WHERE sku = ?"
            : "SELECT 1 FROM producto WHERE sku = ? AND producto_id <> ?";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setString(1, sku);
            if (excepto != null) consulta.setInt(2, excepto);
            try (ResultSet fila = consulta.executeQuery()) { return fila.next(); }
        }
    }

    static void bloquear(Connection conexion) throws SQLException {
        try (PreparedStatement bloqueo = conexion.prepareStatement(
            "LOCK TABLE producto IN SHARE ROW EXCLUSIVE MODE")) {
            bloqueo.execute();
        }
        try (PreparedStatement bloqueo = conexion.prepareStatement(
            "LOCK TABLE inventario_producto IN SHARE ROW EXCLUSIVE MODE")) {
            bloqueo.execute();
        }
    }

    static int siguienteId(Connection conexion, String tabla, String columna) throws SQLException {
        String sql = "SELECT COALESCE(MAX(" + columna + "), 0)::bigint + 1 FROM " + tabla;
        try (PreparedStatement consulta = conexion.prepareStatement(sql);
             ResultSet fila = consulta.executeQuery()) {
            fila.next();
            long valor = fila.getLong(1);
            if (valor > Integer.MAX_VALUE)
                throw new Validaciones.Conflicto("No hay identificadores disponibles para " + tabla);
            return (int) valor;
        }
    }

    private static Integer enteroNulo(ResultSet filas, String columna) throws SQLException {
        int valor = filas.getInt(columna);
        return filas.wasNull() ? null : valor;
    }
}

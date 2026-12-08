package productos;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class Consultar {
    private static final String SQL = """
        SELECT
            p.producto_id, p.sku, p.nombre, p.descripcion, p.categoria_id,
            c.nombre_categoria, p.precio, p.tiempo_preparacion_min,
            p.imagen, p.creado_en, i.inv_producto_id, i.stock_disponible,
            i.stock_minimo, i.actualizado_en, p.activo
        FROM producto p
        LEFT JOIN categoria c ON c.categoria_id = p.categoria_id
        LEFT JOIN inventario_producto i ON i.producto_id = p.producto_id
        %s
        ORDER BY p.producto_id
        """;

    private Consultar() {}

    public static List<Producto> todos() throws SQLException {
        return todos(false);
    }

    public static List<Producto> todos(boolean incluirInactivos) throws SQLException {
        try (Connection conexion = Conexion.conectar();
             PreparedStatement consulta = conexion.prepareStatement(
                 SQL.formatted(incluirInactivos ? "" : "WHERE p.activo = TRUE"))) {
            return leerProductos(consulta);
        }
    }

    private static List<Producto> leerProductos(PreparedStatement consulta)
        throws SQLException {

        List<Producto> productos = new ArrayList<>();
        Set<Integer> identificadores = new HashSet<>();

        try (ResultSet filas = consulta.executeQuery()) {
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
                    filas.getObject("actualizado_en", java.time.LocalDateTime.class),
                    filas.getBoolean("activo")
                ));
            }
        }
        return productos;
    }

    public static Map<String, Object> paginar(
        boolean autorizado, boolean mostrarInactivos,
        int pagina, int tam, String q, String estado, String categoria
    ) throws SQLException {

        if (tam != 10 && tam != 30 && tam != 100) tam = 10;

        String filtros = """
            FROM producto p
            LEFT JOIN categoria c ON c.categoria_id = p.categoria_id
            LEFT JOIN inventario_producto i ON i.producto_id = p.producto_id
            WHERE (? OR p.activo)
              AND strpos(translate(lower(p.nombre),
                  'áéíóúüñ', 'aeiouun'), ?) > 0
              AND (? = '' OR CASE
                  WHEN COALESCE(i.stock_disponible, 0) > 0
                  THEN 'Disponible' ELSE 'Sin stock' END = ?)
              AND (? = '' OR COALESCE(NULLIF(c.nombre_categoria, ''),
                  'Sin categoria') = ?)
            """;

        boolean incluir = autorizado && mostrarInactivos;

        try (Connection conexion = Conexion.conectar()) {
            long total;

            try (PreparedStatement consulta = conexion.prepareStatement(
                "SELECT COUNT(DISTINCT p.producto_id) " + filtros)) {

                parametros(consulta, incluir, q, estado, categoria);

                try (ResultSet r = consulta.executeQuery()) {
                    r.next();
                    total = r.getLong(1);
                }
            }

            long paginas = Math.max(1, (total + tam - 1) / tam);
            int actual = (int) Math.min(Math.max(1, pagina), paginas);
            long offset = (long) (actual - 1) * tam;

            String condicion = "WHERE p.producto_id IN (SELECT p.producto_id "
                + filtros
                + " GROUP BY p.producto_id ORDER BY p.producto_id LIMIT ? OFFSET ?)";

            List<Producto> datos;

            try (PreparedStatement consulta = conexion.prepareStatement(
                SQL.formatted(condicion))) {

                parametros(consulta, incluir, q, estado, categoria);
                consulta.setInt(7, tam);
                consulta.setLong(8, offset);
                datos = leerProductos(consulta);
            }

            long desactivados = 0;

            if (autorizado) {
                try (PreparedStatement consulta = conexion.prepareStatement(
                    "SELECT COUNT(*) FROM producto WHERE activo = FALSE");
                    ResultSet r = consulta.executeQuery()) {

                    r.next();
                    desactivados = r.getLong(1);
                }
            }

            return Map.of(
                "datos", datos,
                "total", total,
                "pagina", actual,
                "por_pagina", tam,
                "paginas", paginas,
                "desde", total == 0 ? 0 : offset + 1,
                "hasta", Math.min(offset + tam, total),
                "desactivados", desactivados
            );
        }
    }

    private static void parametros(
        PreparedStatement p, boolean incluir,
        String q, String estado, String categoria
    ) throws SQLException {
        p.setBoolean(1, incluir);
        p.setString(2, q);
        p.setString(3, estado);
        p.setString(4, estado);
        p.setString(5, categoria);
        p.setString(6, categoria);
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

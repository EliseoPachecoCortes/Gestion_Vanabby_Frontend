package monitoreo;

import database.Conexion;
import java.sql.*;
import java.util.Map;
import java.time.LocalDate;

public class Almacen {

    public static Map<String, Object> consultar(LocalDate desde, LocalDate hastaExclusiva)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {

            var productos = Consulta.filas(c, """
                WITH vendidos AS (
                    SELECT dv.producto_id,
                           SUM(dv.cantidad) AS unidades
                    FROM vanabby.detalle_venta dv
                    JOIN vanabby.venta v
                        ON v.venta_id = dv.venta_id
                    WHERE v.estado_venta_id = 3
                      AND v.fecha_venta >= ?
                      AND v.fecha_venta < ?
                    GROUP BY dv.producto_id
                )
                SELECT p.producto_id, p.nombre,
                       COALESCE(cat.nombre_categoria,
                           'Sin categoria') AS categoria,
                       COALESCE(v.unidades, 0) AS ventas,
                       COALESCE(ip.stock_disponible, 0) AS stock,
                       COALESCE(ip.stock_minimo, 0) AS minimo
                FROM vanabby.producto p
                LEFT JOIN vanabby.categoria cat
                    ON cat.categoria_id = p.categoria_id
                LEFT JOIN vanabby.inventario_producto ip
                    ON ip.producto_id = p.producto_id
                LEFT JOIN vendidos v
                    ON v.producto_id = p.producto_id
                ORDER BY ventas DESC, p.nombre
                """, desde, hastaExclusiva);

            var insumos = Consulta.filas(c, """
                SELECT i.ingrediente_id, i.nombre,
                       u.simbolo AS unidad,
                       COALESCE(i.stock_minimo, 0) AS minimo,
                       COALESCE(SUM(l.cantidad), 0) AS vigente
                FROM vanabby.ingrediente i
                JOIN vanabby.unidad_medida u
                    ON u.unidad_medida_id = i.unidad_medida_id
                LEFT JOIN vanabby.lote_inventario l
                    ON l.ingrediente_id = i.ingrediente_id
                   AND l.unidad_medida_id = i.unidad_medida_id
                   AND l.cantidad > 0
                   AND (l.fecha_caducidad IS NULL
                        OR l.fecha_caducidad >= CURRENT_DATE)
                GROUP BY i.ingrediente_id, i.nombre,
                         u.simbolo, i.stock_minimo
                ORDER BY vigente ASC, i.nombre
                """);

            var caducidades = Consulta.filas(c, """
                SELECT l.lote_id, l.numero_lote,
                       i.nombre, l.cantidad,
                       u.simbolo AS unidad,
                       l.fecha_caducidad::text AS caducidad,
                       l.fecha_caducidad - CURRENT_DATE AS dias
                FROM vanabby.lote_inventario l
                JOIN vanabby.ingrediente i
                    ON i.ingrediente_id = l.ingrediente_id
                JOIN vanabby.unidad_medida u
                    ON u.unidad_medida_id = l.unidad_medida_id
                WHERE l.cantidad > 0
                  AND l.fecha_caducidad BETWEEN CURRENT_DATE
                      AND CURRENT_DATE + 7
                ORDER BY l.fecha_caducidad
                """);

            return Map.of(
                "productos", productos,
                "insumos", insumos,
                "caducidades", caducidades
            );
        }
    }
}

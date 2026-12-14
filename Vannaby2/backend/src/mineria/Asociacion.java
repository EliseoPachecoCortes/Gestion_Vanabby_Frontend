package mineria;

import java.sql.SQLException;
import java.util.*;

public class Asociacion {

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar("""
            WITH ventas_validas AS (
              SELECT v.venta_id
              FROM vanabby.venta v
              LEFT JOIN vanabby.estado_venta ev USING (estado_venta_id)
              WHERE upper(COALESCE(ev.nombre_estado, '')) <> 'CANCELADO'
            ),
            articulos AS (
              SELECT DISTINCT d.venta_id, d.producto_id
              FROM vanabby.detalle_venta d
              JOIN ventas_validas vv USING (venta_id)
              JOIN vanabby.producto p USING (producto_id)
            ),
            total_ventas AS (
              SELECT count(*)::numeric AS cantidad
              FROM ventas_validas
            ),
            ventas_producto AS (
              SELECT producto_id, count(DISTINCT venta_id)::numeric AS cantidad
              FROM articulos
              GROUP BY producto_id
            ),
            pares AS (
              SELECT a.producto_id AS producto_a_id, b.producto_id AS producto_b_id,
                     count(*)::numeric AS ventas_juntas
              FROM articulos a
              JOIN articulos b
                ON b.venta_id = a.venta_id
               AND b.producto_id > a.producto_id
              GROUP BY a.producto_id, b.producto_id
            ),
            metricas AS (
              SELECT pa.producto_a_id, pa.producto_b_id, pa.ventas_juntas,
                     COALESCE(pa.ventas_juntas / NULLIF(tv.cantidad, 0), 0) AS soporte,
                     COALESCE(pa.ventas_juntas / NULLIF(va.cantidad, 0), 0) AS confianza_a_b,
                     COALESCE(pa.ventas_juntas / NULLIF(vb.cantidad, 0), 0) AS confianza_b_a,
                     COALESCE(va.cantidad / NULLIF(tv.cantidad, 0), 0) AS soporte_a,
                     COALESCE(vb.cantidad / NULLIF(tv.cantidad, 0), 0) AS soporte_b
              FROM pares pa
              JOIN ventas_producto va ON va.producto_id = pa.producto_a_id
              JOIN ventas_producto vb ON vb.producto_id = pa.producto_b_id
              CROSS JOIN total_ventas tv
            )
            SELECT m.producto_a_id, a.nombre AS producto_a,
                   m.producto_b_id, b.nombre AS producto_b,
                   m.ventas_juntas,
                   round(m.soporte, 6) AS soporte,
                   round(m.confianza_a_b, 6) AS confianza_a_b,
                   round(m.confianza_b_a, 6) AS confianza_b_a,
                   round(COALESCE(m.confianza_a_b / NULLIF(m.soporte_b, 0), 0), 6) AS lift_a_b,
                   round(COALESCE(m.confianza_b_a / NULLIF(m.soporte_a, 0), 0), 6) AS lift_b_a
            FROM metricas m
            JOIN vanabby.producto a ON a.producto_id = m.producto_a_id
            JOIN vanabby.producto b ON b.producto_id = m.producto_b_id
            ORDER BY m.ventas_juntas DESC,
                     GREATEST(m.confianza_a_b / NULLIF(m.soporte_b, 0),
                              m.confianza_b_a / NULLIF(m.soporte_a, 0)) DESC NULLS LAST,
                     a.nombre, b.nombre
            LIMIT 100
            """);
    }
}

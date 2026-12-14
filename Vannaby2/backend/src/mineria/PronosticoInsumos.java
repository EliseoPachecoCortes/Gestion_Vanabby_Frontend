package mineria;

import java.sql.SQLException;
import java.util.*;

public class PronosticoInsumos {

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar("""
            WITH ventas_validas AS (
              SELECT v.venta_id, v.fecha_venta
              FROM vanabby.venta v
              LEFT JOIN vanabby.estado_venta ev USING (estado_venta_id)
              WHERE upper(COALESCE(ev.nombre_estado, '')) <> 'CANCELADO'
                AND v.fecha_venta >= CURRENT_DATE::timestamp - interval '60 days'
                AND v.fecha_venta < CURRENT_DATE::timestamp
            ),
            dias AS (
              SELECT generate_series(
                       CURRENT_DATE::timestamp - interval '60 days',
                       CURRENT_DATE::timestamp - interval '1 day',
                       interval '1 day'
                     )::date AS dia
            ),
            receta_producto AS (
              SELECT DISTINCT ON (r.producto_id)
                     r.producto_id, r.receta_id, r.rendimiento
              FROM vanabby.receta r
              WHERE r.rendimiento > 0
              ORDER BY r.producto_id, r.receta_id DESC
            ),
            consumo_diario AS (
              SELECT ri.ingrediente_id, vv.fecha_venta::date AS dia,
                     sum(dv.cantidad::numeric * COALESCE(ri.cantidad, 0) / NULLIF(rp.rendimiento, 0)) AS cantidad
              FROM ventas_validas vv
              JOIN vanabby.detalle_venta dv USING (venta_id)
              JOIN receta_producto rp USING (producto_id)
              JOIN vanabby.receta_ingrediente ri USING (receta_id)
              GROUP BY ri.ingrediente_id, vv.fecha_venta::date
            ),
            media_ponderada AS (
              SELECT i.ingrediente_id,
                     COALESCE(
                       sum(COALESCE(cd.cantidad, 0) * (61 - (CURRENT_DATE - dias.dia)))
                         / NULLIF(sum(61 - (CURRENT_DATE - dias.dia)), 0),
                       0
                     ) AS consumo_diario_ponderado
              FROM vanabby.ingrediente i
              CROSS JOIN dias
              LEFT JOIN consumo_diario cd
                ON cd.ingrediente_id = i.ingrediente_id
               AND cd.dia = dias.dia
              GROUP BY i.ingrediente_id
            ),
            stock_vigente AS (
              SELECT li.ingrediente_id, sum(li.cantidad)::numeric AS cantidad
              FROM vanabby.lote_inventario li
              WHERE li.cantidad > 0
                AND (li.fecha_caducidad IS NULL OR li.fecha_caducidad >= CURRENT_DATE)
              GROUP BY li.ingrediente_id
            )
            SELECT i.ingrediente_id, i.nombre AS ingrediente, um.simbolo AS unidad_medida,
                   round(mp.consumo_diario_ponderado, 4) AS consumo_diario_ponderado,
                   round(mp.consumo_diario_ponderado * 7, 4) AS pronostico_7_dias,
                   round(GREATEST(mp.consumo_diario_ponderado * 7 - COALESCE(sv.cantidad, 0), 0), 4) AS deficit_7_dias,
                   round(GREATEST(mp.consumo_diario_ponderado * 7 - COALESCE(sv.cantidad, 0), 0), 4) AS compra_sugerida_7_dias,
                   round(mp.consumo_diario_ponderado * 15, 4) AS pronostico_15_dias,
                   round(GREATEST(mp.consumo_diario_ponderado * 15 - COALESCE(sv.cantidad, 0), 0), 4) AS deficit_15_dias,
                   round(GREATEST(mp.consumo_diario_ponderado * 15 - COALESCE(sv.cantidad, 0), 0), 4) AS compra_sugerida_15_dias,
                   COALESCE(sv.cantidad, 0)::numeric(14,4) AS stock_disponible
            FROM media_ponderada mp
            JOIN vanabby.ingrediente i USING (ingrediente_id)
            JOIN vanabby.unidad_medida um USING (unidad_medida_id)
            LEFT JOIN stock_vigente sv USING (ingrediente_id)
            ORDER BY deficit_15_dias DESC, i.nombre
            """);
    }
}

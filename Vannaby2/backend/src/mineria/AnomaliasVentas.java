package mineria;

import java.sql.SQLException;
import java.util.*;

public class AnomaliasVentas {

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar("""
            WITH ventas_validas AS (
              SELECT v.fecha_venta::date AS dia, v.total
              FROM vanabby.venta v
              LEFT JOIN vanabby.estado_venta ev USING (estado_venta_id)
              WHERE upper(COALESCE(ev.nombre_estado, '')) <> 'CANCELADO'
                AND v.fecha_venta >= CURRENT_DATE::timestamp - interval '90 days'
                AND v.fecha_venta < CURRENT_DATE::timestamp
            ),
            dias AS (
              SELECT generate_series(
                       CURRENT_DATE::timestamp - interval '90 days',
                       CURRENT_DATE::timestamp - interval '1 day',
                       interval '1 day'
                     )::date AS dia
            ),
            ventas_diarias AS (
              SELECT d.dia, COALESCE(sum(vv.total), 0)::numeric AS monto_real
              FROM dias d
              LEFT JOIN ventas_validas vv USING (dia)
              GROUP BY d.dia
            ),
            estadistica AS (
              SELECT dia, monto_real,
                     avg(monto_real) OVER (
                       ORDER BY dia ROWS BETWEEN 30 PRECEDING AND 1 PRECEDING
                     ) AS promedio_esperado,
                     (stddev_pop(monto_real) OVER (
                       ORDER BY dia ROWS BETWEEN 30 PRECEDING AND 1 PRECEDING
                     ))::numeric AS desviacion_estandar
              FROM ventas_diarias
            )
            SELECT dia AS fecha, monto_real, round(promedio_esperado, 2) AS promedio_esperado,
                   round((monto_real - promedio_esperado) / NULLIF(desviacion_estandar, 0), 4) AS z_score,
                   round((monto_real - promedio_esperado) * 100 / NULLIF(promedio_esperado, 0), 2) AS desviacion_porcentual
            FROM estadistica
            WHERE dia >= CURRENT_DATE - 30
              AND promedio_esperado > 0
              AND desviacion_estandar > 0
              AND monto_real < promedio_esperado - 1.5 * desviacion_estandar
            ORDER BY dia DESC
            """);
    }
}

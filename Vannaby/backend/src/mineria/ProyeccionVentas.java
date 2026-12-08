package mineria;

import java.sql.SQLException;
import java.util.*;

public class ProyeccionVentas {

    private static final String HISTORICO = """
        WITH ventas_validas AS (
            SELECT v.fecha_venta::date AS dia, v.total
            FROM vanabby.venta v
            LEFT JOIN vanabby.estado_venta ev USING (estado_venta_id)
            WHERE upper(COALESCE(ev.nombre_estado, '')) <> 'CANCELADO'
              AND v.fecha_venta >= CURRENT_DATE - 60
              AND v.fecha_venta < CURRENT_DATE
        ),
        limite AS (
            SELECT MIN(dia) AS inicio FROM ventas_validas
        ),
        dias AS (
            SELECT l.inicio + g.n AS dia
            FROM limite l
            CROSS JOIN LATERAL generate_series(
                0, CURRENT_DATE - l.inicio - 1
            ) AS g(n)
        ),
        diario AS (
            SELECT d.dia,
                   COUNT(v.dia) AS operaciones,
                   COALESCE(SUM(v.total), 0)::numeric AS monto,
                   61 - (CURRENT_DATE - d.dia) AS peso
            FROM dias d
            LEFT JOIN ventas_validas v USING (dia)
            GROUP BY d.dia
        )
        """;

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar(HISTORICO + """
            SELECT COUNT(*) AS dias_observados,
                   COALESCE(SUM(operaciones), 0) AS ventas_registradas,
                   ROUND(SUM(monto), 2) AS ventas_totales,
                   ROUND(SUM(monto * peso) /
                         NULLIF(SUM(peso), 0), 2) AS promedio_ponderado,
                   ROUND(7 * SUM(monto * peso) /
                         NULLIF(SUM(peso), 0), 2) AS proyeccion_7_dias,
                   ROUND(15 * SUM(monto * peso) /
                         NULLIF(SUM(peso), 0), 2) AS proyeccion_15_dias
            FROM diario
            """);
    }

    public static List<Map<String, Object>> temporalidad()
        throws SQLException {

        return Consulta.listar(HISTORICO + """
            SELECT EXTRACT(ISODOW FROM dia)::integer AS dia_semana,
                   COUNT(*) AS dias_observados,
                   SUM(operaciones) AS ventas,
                   ROUND(SUM(monto), 2) AS ingresos,
                   ROUND(AVG(monto), 2) AS promedio_diario
            FROM diario
            GROUP BY 1
            ORDER BY 1
            """);
    }
}

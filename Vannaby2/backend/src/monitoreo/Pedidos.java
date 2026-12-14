package monitoreo;

import database.Conexion;
import java.sql.*;
import java.util.Map;
import java.time.LocalDate;

public class Pedidos {

    private static final String BASE = """
        WITH datos AS (
            SELECT p.pedido_id, p.estado_pedido_id,
                   p.fecha_pedido, p.fecha_entrega_programada,
                   ep.nombre_estado AS estado,
                   CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                       cl.ap_materno) AS cliente,
                   en.envio_id, en.fecha_salida, en.fecha_entrega_real,
                   COALESCE(
                       NULLIF(CONCAT_WS(' ', em.nombre,
                           em.ap_paterno, em.ap_materno), ''),
                       'Sin asignar'
                   ) AS conductor
            FROM vanabby.pedido p
            JOIN vanabby.cliente cl
                ON cl.cliente_id = p.cliente_id
            JOIN vanabby.estado_pedido ep
                ON ep.estado_pedido_id = p.estado_pedido_id
            LEFT JOIN LATERAL (
                SELECT *
                FROM vanabby.envio e
                WHERE e.pedido_id = p.pedido_id
                ORDER BY e.envio_id DESC
                LIMIT 1
            ) en ON TRUE
            LEFT JOIN vanabby.empleado em
                ON em.empleado_id = en.empleado_id
        )
        """;

    public static Map<String, Object> consultar(LocalDate desde, LocalDate hastaExclusiva)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {

            var resumen = Consulta.filas(c, BASE + """
                SELECT
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 1
                    ) AS pendientes,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 2
                    ) AS confirmados,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 3
                    ) AS preparacion,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 4
                    ) AS listos,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 5
                    ) AS en_ruta,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 6
                    ) AS entregados,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id = 7
                    ) AS cancelados,
                    COUNT(*) FILTER (
                        WHERE estado_pedido_id BETWEEN 1 AND 5
                          AND fecha_entrega_programada < LOCALTIMESTAMP
                    ) AS retrasados,
                    ROUND(
                        100.0 * COUNT(*) FILTER (
                            WHERE estado_pedido_id = 6
                              AND fecha_entrega_real <= fecha_entrega_programada
                        ) / NULLIF(COUNT(*) FILTER (
                            WHERE estado_pedido_id = 6
                              AND fecha_entrega_real IS NOT NULL
                              AND fecha_entrega_programada IS NOT NULL
                        ), 0), 2
                    ) AS puntualidad,
                    ROUND(AVG(
                        EXTRACT(EPOCH FROM
                            (fecha_entrega_real - fecha_salida)
                        ) / 60
                    ) FILTER (
                        WHERE estado_pedido_id = 6
                          AND fecha_entrega_real >= fecha_salida
                    ), 2) AS minutos_entrega
                FROM datos
                WHERE fecha_pedido >= ?
                  AND fecha_pedido < ?
                """, desde, hastaExclusiva).getFirst();

            var activos = Consulta.filas(c, BASE + """
                SELECT pedido_id, cliente, estado,
                       estado_pedido_id, conductor, envio_id,
                       fecha_pedido::text,
                       fecha_entrega_programada::text,
                       fecha_salida::text,
                       fecha_entrega_real::text,
                       COALESCE(
                           fecha_entrega_programada < LOCALTIMESTAMP,
                           FALSE
                       ) AS retrasado
                FROM datos
                WHERE estado_pedido_id BETWEEN 1 AND 5
                  AND fecha_pedido >= ?
                  AND fecha_pedido < ?
                ORDER BY fecha_entrega_programada NULLS LAST
                """, desde, hastaExclusiva);

            return Map.of(
                "resumen", resumen,
                "activos", activos
            );
        }
    }
}

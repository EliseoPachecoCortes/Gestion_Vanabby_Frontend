package monitoreo;

import database.Conexion;
import java.sql.*;
import java.util.Map;
import java.time.LocalDate;

public class Clientes {

    public static Map<String, Object> consultar(LocalDate desde, LocalDate hastaExclusiva)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {

            var resumen = Consulta.filas(c, """
                WITH compradores AS (
                    SELECT cliente_id,
                           MIN(fecha_venta) AS primera,
                           MAX(fecha_venta) AS ultima,
                           COUNT(*) AS compras
                    FROM vanabby.venta
                    WHERE estado_venta_id = 3
                      AND cliente_id IS NOT NULL
                      AND fecha_venta < ?
                    GROUP BY cliente_id
                )
                SELECT
                    COUNT(*) FILTER (
                        WHERE compras > 1
                    ) AS recurrentes,
                    COUNT(*) FILTER (
                        WHERE compras = 1
                    ) AS primera_compra,
                    COUNT(*) AS total
                FROM compradores
                WHERE ultima >= ?
                """, hastaExclusiva, desde).getFirst();

            var clientes = Consulta.filas(c, """
                SELECT cl.cliente_id,
                       CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                           cl.ap_materno) AS nombre,
                       cl.telefono, cl.correo,
                       COUNT(v.venta_id) AS compras,
                       COALESCE(SUM(v.total), 0) AS total,
                       COALESCE(ROUND(AVG(v.total), 2), 0) AS ticket_promedio
                FROM vanabby.cliente cl
                LEFT JOIN vanabby.venta v
                    ON v.cliente_id = cl.cliente_id
                   AND v.estado_venta_id = 3
                GROUP BY cl.cliente_id
                ORDER BY total DESC, nombre
                """);

            var ventas = Consulta.filas(c, """
                SELECT DATE_TRUNC('hour', fecha_venta)::text AS fecha,
                       SUM(total) AS total,
                       COUNT(*) AS operaciones
                FROM vanabby.venta
                WHERE estado_venta_id = 3
                  AND fecha_venta >= ?
                  AND fecha_venta < ?
                GROUP BY DATE_TRUNC('hour', fecha_venta)
                ORDER BY DATE_TRUNC('hour', fecha_venta)
                """, desde, hastaExclusiva);

            var demanda = Consulta.filas(c, """
                SELECT EXTRACT(ISODOW FROM fecha_venta)::int AS dia,
                       EXTRACT(HOUR FROM fecha_venta)::int AS hora,
                       COUNT(*) AS operaciones
                FROM vanabby.venta
                WHERE estado_venta_id = 3
                  AND fecha_venta >= ?
                  AND fecha_venta < ?
                GROUP BY 1, 2
                ORDER BY 1, 2
                """, desde, hastaExclusiva);

            var historial = Consulta.filas(c, """
                SELECT v.venta_id, v.cliente_id, v.pedido_id,
                       v.fecha_venta::text AS fecha,
                       v.total, ev.nombre_estado AS estado,
                       COALESCE((
                           SELECT STRING_AGG(
                               p.nombre || ' x ' || dv.cantidad,
                               ', ' ORDER BY p.nombre
                           )
                           FROM vanabby.detalle_venta dv
                           JOIN vanabby.producto p
                               ON p.producto_id = dv.producto_id
                           WHERE dv.venta_id = v.venta_id
                       ), '') AS productos
                FROM vanabby.venta v
                LEFT JOIN vanabby.estado_venta ev
                    ON ev.estado_venta_id = v.estado_venta_id
                WHERE v.cliente_id IS NOT NULL
                ORDER BY v.fecha_venta DESC
                """);

            return Map.of(
                "resumen", resumen,
                "clientes", clientes,
                "ventas", ventas,
                "demanda", demanda,
                "historial", historial
            );
        }
    }
}

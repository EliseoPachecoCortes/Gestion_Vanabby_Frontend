package mineria;

import java.sql.SQLException;
import java.util.*;

public class Rfm {

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar("""
            WITH ventas_validas AS (
              SELECT v.venta_id, v.cliente_id, v.fecha_venta, v.total
              FROM vanabby.venta v
              LEFT JOIN vanabby.estado_venta ev USING (estado_venta_id)
              WHERE upper(COALESCE(ev.nombre_estado, '')) <> 'CANCELADO'
            ),
            datos_cliente AS (
              SELECT c.cliente_id,
                     concat_ws(' ', c.nombre, c.ap_paterno, c.ap_materno) AS cliente,
                     max(v.fecha_venta)::date AS ultima_compra,
                     CURRENT_DATE - max(v.fecha_venta)::date AS recencia_dias,
                     count(v.venta_id)::integer AS frecuencia,
                     COALESCE(sum(v.total), 0)::numeric(14,2) AS valor_monetario
              FROM vanabby.cliente c
              LEFT JOIN ventas_validas v ON v.cliente_id = c.cliente_id
              GROUP BY c.cliente_id, c.nombre, c.ap_paterno, c.ap_materno
            ),
            puntuaciones AS (
              SELECT d.cliente_id,
                     ntile(5) OVER (ORDER BY d.recencia_dias DESC, d.cliente_id) AS score_r,
                     ntile(5) OVER (ORDER BY d.frecuencia, d.cliente_id) AS score_f,
                     ntile(5) OVER (ORDER BY d.valor_monetario, d.cliente_id) AS score_m,
                     count(*) OVER () AS clientes_con_compra
              FROM datos_cliente d
              WHERE d.frecuencia > 0
            )
            SELECT d.cliente_id, d.cliente, d.ultima_compra, d.recencia_dias,
                   d.frecuencia, d.valor_monetario,
                   p.score_r, p.score_f, p.score_m,
                   CASE
                     WHEN d.frecuencia <= 1 THEN 'Nuevos'
                     WHEN p.score_r >= ceil(LEAST(5, p.clientes_con_compra) * 0.8)
                      AND p.score_f >= ceil(LEAST(5, p.clientes_con_compra) * 0.8)
                      AND p.score_m >= ceil(LEAST(5, p.clientes_con_compra) * 0.8) THEN 'VIP'
                     WHEN p.score_r <= GREATEST(1, floor(LEAST(5, p.clientes_con_compra) * 0.4)) THEN 'En riesgo'
                     WHEN p.score_f >= ceil(LEAST(5, p.clientes_con_compra) * 0.8) THEN 'Frecuentes'
                     ELSE 'Nuevos'
                   END AS segmento
            FROM datos_cliente d
            LEFT JOIN puntuaciones p USING (cliente_id)
            ORDER BY CASE
                       WHEN d.frecuencia > 1
                        AND p.score_r >= ceil(LEAST(5, p.clientes_con_compra) * 0.8)
                        AND p.score_f >= ceil(LEAST(5, p.clientes_con_compra) * 0.8)
                        AND p.score_m >= ceil(LEAST(5, p.clientes_con_compra) * 0.8) THEN 1
                       WHEN d.frecuencia > 1
                        AND p.score_r <= GREATEST(1, floor(LEAST(5, p.clientes_con_compra) * 0.4)) THEN 3
                       WHEN d.frecuencia > 1
                        AND p.score_f >= ceil(LEAST(5, p.clientes_con_compra) * 0.8) THEN 2
                       ELSE 4
                     END,
                     d.valor_monetario DESC, d.frecuencia DESC, d.cliente
            """);
    }
}

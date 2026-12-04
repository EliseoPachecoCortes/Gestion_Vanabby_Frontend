const { consulta } = require("../db");

const SEGMENTOS_RFM = ["VIP", "Frecuentes", "En riesgo", "Nuevos"];

async function asociacion(_req, res) {
  const { rows } = await consulta(`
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
    LIMIT 100`);
  res.json(rows);
}

async function rfm(_req, res) {
  const { rows } = await consulta(`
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
             d.valor_monetario DESC, d.frecuencia DESC, d.cliente`);

  const conteos = new Map(SEGMENTOS_RFM.map((segmento) => [segmento, 0]));
  rows.forEach((cliente) => conteos.set(cliente.segmento, conteos.get(cliente.segmento) + 1));
  res.json({
    resumen: SEGMENTOS_RFM.map((segmento) => ({ segmento, clientes: conteos.get(segmento) })),
    clientes: rows,
  });
}

async function pronosticoInsumos(_req, res) {
  const { rows } = await consulta(`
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
      ORDER BY r.producto_id, r.receta_id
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
    ORDER BY deficit_15_dias DESC, i.nombre`);
  res.json(rows);
}

async function anomalias(_req, res) {
  const [inventario, ventas] = await Promise.all([
    consulta(`
      SELECT li.lote_id, li.numero_lote, i.ingrediente_id, i.nombre AS ingrediente,
             li.cantidad, um.simbolo AS unidad_medida, li.fecha_caducidad,
             li.fecha_caducidad - CURRENT_DATE AS dias_hasta_caducidad,
             CASE WHEN li.fecha_caducidad < CURRENT_DATE THEN 'Caducado' ELSE 'Por caducar' END AS alerta
      FROM vanabby.lote_inventario li
      JOIN vanabby.ingrediente i USING (ingrediente_id)
      LEFT JOIN vanabby.unidad_medida um USING (unidad_medida_id)
      WHERE li.cantidad > 0
        AND li.fecha_caducidad IS NOT NULL
        AND li.fecha_caducidad <= CURRENT_DATE + 7
      ORDER BY li.fecha_caducidad, i.nombre, li.numero_lote`),
    consulta(`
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
      ORDER BY dia DESC`)
  ]);
  res.json({ inventario: inventario.rows, ventas: ventas.rows });
}

module.exports = { asociacion, rfm, pronosticoInsumos, anomalias };

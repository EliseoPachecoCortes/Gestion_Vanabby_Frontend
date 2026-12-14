package monitoreo;

import database.Conexion;
import java.sql.*;
import java.util.Map;

public class Consumo {

    public static Map<String, Object> consultar(int dias)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {

            var historial = Consulta.filas(c, """
                SELECT i.ingrediente_id, i.nombre,
                       u.simbolo AS unidad,
                       pr.fecha_produccion::date::text AS fecha,
                       SUM(d.cantidad_consumida) AS consumo
                FROM vanabby.detalle_produccion d
                JOIN vanabby.produccion pr
                    ON pr.produccion_id = d.produccion_id
                JOIN vanabby.ingrediente i
                    ON i.ingrediente_id = d.ingrediente_id
                JOIN vanabby.unidad_medida u
                    ON u.unidad_medida_id = d.unidad_medida_id
                WHERE pr.fecha_produccion >= CURRENT_DATE - (? - 1)
                  AND pr.fecha_produccion < CURRENT_DATE + 1
                GROUP BY i.ingrediente_id, i.nombre, u.simbolo,
                         pr.fecha_produccion::date
                ORDER BY fecha, i.nombre
                """, dias);

            var lotes = Consulta.filas(c, """
                SELECT l.lote_id, l.ingrediente_id,
                       l.numero_lote, i.nombre,
                       l.cantidad, u.simbolo AS unidad,
                       l.fecha_caducidad::text AS caducidad,
                       CASE
                           WHEN l.cantidad <= 0 THEN 'Agotado'
                           WHEN l.fecha_caducidad < CURRENT_DATE
                               THEN 'Caducado'
                           WHEN l.fecha_caducidad <= CURRENT_DATE + 7
                               THEN 'Por caducar'
                           ELSE 'Vigente'
                       END AS estado
                FROM vanabby.lote_inventario l
                JOIN vanabby.ingrediente i
                    ON i.ingrediente_id = l.ingrediente_id
                JOIN vanabby.unidad_medida u
                    ON u.unidad_medida_id = l.unidad_medida_id
                ORDER BY i.nombre, l.fecha_caducidad NULLS LAST
                """);

            return Map.of(
                "historial", historial,
                "lotes", lotes
            );
        }
    }
}

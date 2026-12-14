package monitoreo;

import database.Conexion;
import java.sql.*;
import java.util.List;
import java.util.Map;

public class Auditoria {

    public static List<Map<String, Object>> consultar()
        throws SQLException {

        try (Connection c = Conexion.conectar()) {

            return Consulta.filas(c, """
                WITH movimientos AS (

                    SELECT
                        'BLQ-' || b.bloqueo_id AS id,
                        b.fecha_bloqueo AS fecha_evento,
                        NULL::integer AS empleado_id,
                        'Usuarios' AS modulo,
                        'Bloqueo de cuenta' AS accion,
                        COALESCE(e.nombre_usuario,
                            'Cliente #' || b.cliente_id, 'Cuenta') AS registro,
                        'No registrado' AS anterior,
                        'Bloqueado: ' || COALESCE(b.motivo, '') AS nuevo,
                        TRUE AS sensible
                    FROM vanabby.bloqueo b
                    LEFT JOIN vanabby.empleado e
                        ON e.empleado_id = b.empleado_id
                    WHERE b.fecha_bloqueo IS NOT NULL

                    UNION ALL

                    SELECT
                        'DES-' || b.bloqueo_id,
                        b.fecha_desbloqueo,
                        b.desbloqueado_por_empleado_id,
                        'Usuarios',
                        'Desbloqueo de cuenta',
                        COALESCE(e.nombre_usuario,
                            'Cliente #' || b.cliente_id, 'Cuenta'),
                        'Bloqueado',
                        'Desbloqueado',
                        TRUE
                    FROM vanabby.bloqueo b
                    LEFT JOIN vanabby.empleado e
                        ON e.empleado_id = b.empleado_id
                    WHERE b.fecha_desbloqueo IS NOT NULL

                    UNION ALL

                    SELECT
                        'PRO-' || pr.produccion_id,
                        pr.fecha_produccion,
                        pr.empleado_id,
                        'Producción',
                        'Registrar producción',
                        p.nombre,
                        '—',
                        pr.unidades || ' unidades producidas',
                        FALSE
                    FROM vanabby.produccion pr
                    JOIN vanabby.producto p
                        ON p.producto_id = pr.producto_id

                    UNION ALL

                    SELECT
                        'PAG-' || pv.pago_venta_id,
                        pv.pagado_en,
                        pv.registrado_por,
                        'Pagos',
                        'Registrar pago',
                        'Venta #' || COALESCE(pv.venta_id::text, '—'),
                        '—',
                        '$' || pv.monto || ' MXN',
                        FALSE
                    FROM vanabby.pago_venta pv
                    WHERE pv.pagado_en IS NOT NULL
                )

                SELECT m.id,
                       TO_CHAR(m.fecha_evento, 'YYYY-MM-DD') AS fecha,
                       TO_CHAR(m.fecha_evento, 'HH24:MI') AS hora,
                       COALESCE(e.nombre_usuario,
                           'No registrado') AS usuario,
                       COALESCE(r.nombre_rol, '—') AS rol,
                       m.modulo, m.accion, m.registro,
                       m.anterior, m.nuevo, m.sensible,
                       m.accion AS titulo,
                       'No registrada' AS ip,
                       'No registrado' AS dispositivo
                FROM movimientos m
                LEFT JOIN vanabby.empleado e
                    ON e.empleado_id = m.empleado_id
                LEFT JOIN vanabby.rol r
                    ON r.rol_id = e.rol_id
                ORDER BY m.fecha_evento DESC, m.id
                """);
        }
    }
}

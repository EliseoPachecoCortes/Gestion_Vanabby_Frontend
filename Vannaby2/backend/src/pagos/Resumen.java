package pagos;

import database.Conexion;
import java.sql.*;
import java.util.Map;

public class Resumen {

    public static Map<String, Object> consultar() throws SQLException {

        String sql = """
            WITH movimientos AS (
                SELECT venta_id, metodo_pago_id,
                       monto, pagado_en AS fecha
                FROM vanabby.pago_venta

                UNION ALL

                SELECT venta_id, metodo_pago_id,
                       monto_anticipo, fecha_registro
                FROM vanabby.anticipo
                WHERE estado_anticipo_id IN (1, 2)
            ),
            saldos AS (
                SELECT v.venta_id,
                       GREATEST(
                           v.total - COALESCE(SUM(m.monto), 0), 0
                       ) AS saldo
                FROM vanabby.venta v
                LEFT JOIN movimientos m ON m.venta_id = v.venta_id
                WHERE v.estado_venta_id IN (1, 2)
                GROUP BY v.venta_id, v.total
            )
            SELECT
                COALESCE(SUM(monto), 0) AS recibido,
                COALESCE(SUM(monto) FILTER (
                    WHERE metodo_pago_id = 1
                ), 0) AS efectivo,
                COALESCE(SUM(monto) FILTER (
                    WHERE metodo_pago_id = 2
                ), 0) AS tarjeta,
                COALESCE(SUM(monto) FILTER (
                    WHERE metodo_pago_id = 3
                ), 0) AS transferencia,
                (SELECT COALESCE(SUM(saldo), 0)
                 FROM saldos) AS pendiente,
                (SELECT COUNT(*) FROM saldos
                 WHERE saldo > 0) AS pedidos
            FROM movimientos
            WHERE fecha >= CURRENT_DATE
              AND fecha < CURRENT_DATE + 1
            """;

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement(sql);
             ResultSet r = p.executeQuery()) {

            r.next();

            return Map.of(
                "recibido", r.getBigDecimal("recibido"),
                "efectivo", r.getBigDecimal("efectivo"),
                "tarjeta", r.getBigDecimal("tarjeta"),
                "transferencia", r.getBigDecimal("transferencia"),
                "pendiente", r.getBigDecimal("pendiente"),
                "pedidos", r.getInt("pedidos")
            );
        }
    }
}

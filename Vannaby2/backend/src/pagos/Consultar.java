package pagos;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

public class Consultar {

    private static final String SQL = """
        SELECT
            v.venta_id,
            v.pedido_id,
            v.cliente_id,
            CONCAT_WS(' ', c.nombre, c.ap_paterno, c.ap_materno) AS cliente,
            GREATEST(v.fecha_venta, a.fecha, p.fecha) AS fecha,
            v.metodo_pago_id,
            m.nombre_metodo AS metodo,
            v.estado_venta_id,
            e.nombre_estado AS estado,
            v.total,
            COALESCE(a.monto, 0) + COALESCE(p.monto, 0) AS pagado
        FROM vanabby.venta v
        LEFT JOIN vanabby.cliente c ON c.cliente_id = v.cliente_id
        LEFT JOIN vanabby.metodo_pago m
            ON m.metodo_pago_id = v.metodo_pago_id
        LEFT JOIN vanabby.estado_venta e
            ON e.estado_venta_id = v.estado_venta_id
        LEFT JOIN (
            SELECT venta_id, SUM(monto_anticipo) AS monto,
                   MAX(fecha_registro) AS fecha
            FROM vanabby.anticipo
            WHERE estado_anticipo_id IN (1, 2)
            GROUP BY venta_id
        ) a ON a.venta_id = v.venta_id
        LEFT JOIN (
            SELECT venta_id, SUM(monto) AS monto,
                   MAX(pagado_en) AS fecha
            FROM vanabby.pago_venta
            GROUP BY venta_id
        ) p ON p.venta_id = v.venta_id
        """;

    public static List<Pago> listar() throws SQLException {
        List<Pago> pagos = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement(
                 SQL + " ORDER BY fecha DESC");
             ResultSet r = p.executeQuery()) {

            while (r.next())
                pagos.add(leer(r));
        }

        return pagos;
    }

    public static Pago uno(Connection c, int id) throws SQLException {
        try (PreparedStatement p = c.prepareStatement(
            SQL + " WHERE v.venta_id = ?")) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new NoSuchElementException("Venta no encontrada");

                return leer(r);
            }
        }
    }

    private static Pago leer(ResultSet r) throws SQLException {
        BigDecimal total = r.getBigDecimal("total");
        BigDecimal pagado = r.getBigDecimal("pagado");

        return new Pago(
            r.getInt("venta_id"),
            r.getObject("pedido_id", Integer.class),
            r.getObject("cliente_id", Integer.class),
            r.getString("cliente"),
            r.getObject("fecha", LocalDateTime.class),
            r.getObject("metodo_pago_id", Integer.class),
            r.getString("metodo"),
            r.getInt("estado_venta_id"),
            r.getString("estado"),
            total,
            pagado,
            total.subtract(pagado).max(BigDecimal.ZERO)
        );
    }
}

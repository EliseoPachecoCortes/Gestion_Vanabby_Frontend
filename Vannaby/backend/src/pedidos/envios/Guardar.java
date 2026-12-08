package pedidos.envios;

import pedidos.DatosPedido;
import java.math.BigDecimal;
import java.sql.*;

public class Guardar {

    public static BigDecimal guardar(
        Connection c, int pedidoId, DatosPedido datos
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT envio_id, fecha_salida, fecha_entrega_real
            FROM vanabby.envio
            WHERE pedido_id = ?
            """)) {

            p.setInt(1, pedidoId);

            try (ResultSet r = p.executeQuery()) {
                if (r.next()) {
                    if (r.getTimestamp("fecha_salida") != null
                        || r.getTimestamp("fecha_entrega_real") != null) {
                        throw new IllegalStateException(
                            "El envio ya fue despachado"
                        );
                    }

                    if (r.next())
                        throw new IllegalStateException(
                            "El pedido tiene varios envios"
                        );
                }
            }
        }

        if (datos.envio() == null) {
            try (PreparedStatement p = c.prepareStatement("""
                DELETE FROM vanabby.envio WHERE pedido_id = ?
                """)) {
                p.setInt(1, pedidoId);
                p.executeUpdate();
            }

            return BigDecimal.ZERO;
        }

        Integer direccion = datos.envio().direccionId();

        if (direccion == null || direccion <= 0)
            throw new IllegalArgumentException("Direccion requerida");

        try (PreparedStatement p = c.prepareStatement("""
            SELECT 1 FROM vanabby.direccion_cliente
            WHERE direccion_id = ? AND cliente_id = ?
            """)) {

            p.setInt(1, direccion);
            p.setInt(2, datos.clienteId());

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new IllegalArgumentException(
                        "La direccion no corresponde al cliente"
                    );
            }
        }

        BigDecimal costo = new BigDecimal("40.00");

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.envio
            SET direccion_id = ?, costo_envio = ?
            WHERE pedido_id = ?
            """)) {

            p.setInt(1, direccion);
            p.setBigDecimal(2, costo);
            p.setInt(3, pedidoId);

            if (p.executeUpdate() > 0) return costo;
        }

        try (PreparedStatement p = c.prepareStatement("""
            INSERT INTO vanabby.envio (
                envio_id, pedido_id, direccion_id, costo_envio
            ) VALUES (
                (SELECT COALESCE(MAX(envio_id), 0) + 1
                 FROM vanabby.envio),
                ?, ?, ?
            )
            """)) {

            p.setInt(1, pedidoId);
            p.setInt(2, direccion);
            p.setBigDecimal(3, costo);
            p.executeUpdate();
        }

        return costo;
    }
}

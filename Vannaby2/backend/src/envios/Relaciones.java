package envios;

import java.sql.*;
import java.math.BigDecimal;
import java.util.NoSuchElementException;

public class Relaciones {

    public record Actual(
        int pedido,
        Integer empleado,
        BigDecimal costo,
        Timestamp salida,
        Timestamp entrega
    ) {}

    public static Actual obtener(Connection c, int id)
        throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT en.*
            FROM vanabby.envio en
            JOIN vanabby.pedido pe ON pe.pedido_id = en.pedido_id
            WHERE en.envio_id = ? AND pe.estado_pedido_id <> 7
            """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new NoSuchElementException(
                        "Envio no disponible"
                    );

                return new Actual(
                    r.getInt("pedido_id"),
                    r.getObject("empleado_id", Integer.class),
                    r.getBigDecimal("costo_envio"),
                    r.getTimestamp("fecha_salida"),
                    r.getTimestamp("fecha_entrega_real")
                );
            }
        }
    }

    public static void comprobar(
        Connection c, DatosEnvio d, int envioId
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT 1
            FROM vanabby.pedido pe
            JOIN vanabby.direccion_cliente di
                ON di.cliente_id = pe.cliente_id
            WHERE pe.pedido_id = ?
                AND di.direccion_id = ?
                AND pe.estado_pedido_id <> 7
            """)) {

            p.setInt(1, d.pedido_id());
            p.setInt(2, d.direccion_id());

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new IllegalArgumentException(
                        "Pedido o direccion incorrectos"
                    );
            }
        }

        try (PreparedStatement p = c.prepareStatement("""
            SELECT 1 FROM vanabby.envio
            WHERE pedido_id = ? AND envio_id <> ?
            """)) {

            p.setInt(1, d.pedido_id());
            p.setInt(2, envioId);

            try (ResultSet r = p.executeQuery()) {
                if (r.next())
                    throw new IllegalStateException(
                        "El pedido ya tiene un envio"
                    );
            }
        }
    }
}

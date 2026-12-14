package pedidos;

import database.Conexion;
import java.sql.*;

public class CambiarEstado {

    public static void bloquear(Connection c) throws SQLException {
        try (Statement s = c.createStatement()) {
            s.execute("""
                LOCK TABLE vanabby.pedido
                IN SHARE ROW EXCLUSIVE MODE
                """);
        }
    }

    public static Pedido cambiar(int id, int estado)
        throws SQLException {

        if (estado < 1 || estado > 6)
            throw new IllegalArgumentException("Estado incorrecto");

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                bloquear(c);
                aplicar(c, id, estado);

                Pedido resultado = Consultar.uno(c, id);
                c.commit();
                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    public static void aplicar(Connection c, int id, int estado)
        throws SQLException {

        bloquear(c);

        int anterior;

        try (PreparedStatement p = c.prepareStatement("""
            SELECT estado_pedido_id
            FROM vanabby.pedido
            WHERE pedido_id = ?
            FOR UPDATE
            """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new IllegalStateException("Pedido no encontrado");

                anterior = r.getInt(1);
            }
        }

        if (anterior == 7)
            throw new IllegalStateException("El pedido esta cancelado");

        if (anterior == 6) {
            if (estado == 6) return;

            throw new IllegalStateException(
                "No se puede revertir un pedido entregado"
            );
        }

        if (estado == 0)
            estado = anterior == 5 ? 4 : anterior;

        if (estado < 1 || estado > 6)
            throw new IllegalArgumentException("Estado incorrecto");

        if (estado == anterior) return;

        if (estado == 6) {
            comprobarPago(c, id);
            descontarInventario(c, id);
        }

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.pedido
            SET estado_pedido_id = ?
            WHERE pedido_id = ?
            """)) {

            p.setInt(1, estado);
            p.setInt(2, id);
            p.executeUpdate();
        }
    }

    private static void comprobarPago(Connection c, int id)
        throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT venta_id
            FROM vanabby.venta
            WHERE pedido_id = ?
            FOR UPDATE
            """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new IllegalStateException("Venta no encontrada");

                int ventaId = r.getInt(1);

                if (r.next())
                    throw new IllegalStateException("Venta duplicada");

                var venta = pagos.Consultar.uno(c, ventaId);

                if (venta.estadoVentaId() != 3 ||
                    venta.saldo().signum() > 0)
                    throw new IllegalStateException(
                        "El pedido debe estar liquidado antes de entregarse"
                    );
            }
        }
    }

    private static void descontarInventario(Connection c, int id)
        throws SQLException {

        try (PreparedStatement consulta = c.prepareStatement("""
            SELECT d.producto_id, SUM(d.cantidad) AS cantidad,
                   p.nombre
            FROM vanabby.detalle_venta d
            JOIN vanabby.venta v ON v.venta_id = d.venta_id
            JOIN vanabby.producto p ON p.producto_id = d.producto_id
            WHERE v.pedido_id = ?
            GROUP BY d.producto_id, p.nombre
            ORDER BY d.producto_id
            """);
             PreparedStatement actualizar = c.prepareStatement("""
            UPDATE vanabby.inventario_producto
            SET stock_disponible = stock_disponible - ?,
                actualizado_en = LOCALTIMESTAMP
            WHERE producto_id = ?
              AND stock_disponible >= ?
            """)) {

            consulta.setInt(1, id);

            try (ResultSet r = consulta.executeQuery()) {

                boolean encontrado = false;

                while (r.next()) {
                    encontrado = true;

                    long cantidad = r.getLong("cantidad");

                    actualizar.setLong(1, cantidad);
                    actualizar.setInt(2, r.getInt("producto_id"));
                    actualizar.setLong(3, cantidad);

                    if (actualizar.executeUpdate() != 1)
                        throw new IllegalStateException(
                            "Inventario insuficiente o incorrecto: "
                            + r.getString("nombre")
                        );
                }

                if (!encontrado)
                    throw new IllegalStateException(
                        "El pedido no tiene productos"
                    );
            }
        }
    }
}

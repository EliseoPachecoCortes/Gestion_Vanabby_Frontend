package envios;

import java.sql.*;
import java.math.BigDecimal;
import pagos.Pago;
import pagos.Consultar;

public class Sincronizar {

    public static void pedido(
        Connection c, int id, Timestamp salida, Timestamp entrega
    ) throws SQLException {

        int estado = entrega != null ? 6 : salida != null ? 5 : 0;

        pedidos.CambiarEstado.aplicar(c, id, estado);
    }

    public static void venta(
        Connection c, int pedidoId,
        BigDecimal anterior, BigDecimal nuevo
    ) throws SQLException {

        if (anterior == null) anterior = BigDecimal.ZERO;

        if (anterior.compareTo(nuevo) == 0) return;

        try (PreparedStatement p = c.prepareStatement("""
            SELECT v.venta_id, v.estado_venta_id,
                   COALESCE((
                       SELECT SUM(d.subtotal)
                       FROM vanabby.detalle_venta d
                       WHERE d.venta_id = v.venta_id
                   ), 0) + ? AS nuevo_total
            FROM vanabby.venta v
            WHERE v.pedido_id = ?
            FOR UPDATE OF v
            """)) {

            p.setBigDecimal(1, nuevo);
            p.setInt(2, pedidoId);

            try (ResultSet r = p.executeQuery()) {

                while (r.next()) {

                    int ventaId = r.getInt("venta_id");
                    int estado = r.getInt("estado_venta_id");

                    if (estado != 1 && estado != 2)
                        throw new IllegalStateException(
                            "No se puede cambiar el costo de una venta pagada o cancelada"
                        );

                    Pago venta = Consultar.uno(c, ventaId);

                    BigDecimal total = r.getBigDecimal("nuevo_total");
                    BigDecimal saldo = total.subtract(venta.pagado());

                    if (saldo.signum() < 0)
                        throw new IllegalStateException(
                            "El nuevo total no puede ser inferior al importe abonado"
                        );

                    if (estado == 2 && saldo.signum() == 0)
                        estado = 3;

                    try (PreparedStatement u = c.prepareStatement("""
                        UPDATE vanabby.venta
                        SET total = ?, estado_venta_id = ?
                        WHERE venta_id = ?
                        """)) {

                        u.setBigDecimal(1, total);
                        u.setInt(2, estado);
                        u.setInt(3, ventaId);
                        u.executeUpdate();
                    }

                    try (PreparedStatement a = c.prepareStatement("""
                        UPDATE vanabby.anticipo
                        SET monto_restante = ?,
                            estado_anticipo_id = ?
                        WHERE venta_id = ?
                          AND estado_anticipo_id = 1
                        """)) {

                        a.setBigDecimal(1, saldo);
                        a.setInt(2, saldo.signum() == 0 ? 2 : 1);
                        a.setInt(3, ventaId);
                        a.executeUpdate();
                    }
                }
            }
        }
    }
}

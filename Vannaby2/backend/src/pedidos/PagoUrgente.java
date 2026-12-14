package pedidos;

import database.Conexion;
import pagos.DatosPago;
import pagos.Pago;
import pagos.Liquidar;
import java.sql.*;
import java.math.BigDecimal;

public class PagoUrgente {

    public static void registrar(
        Connection c, int ventaId, DatosPedido datos
    ) throws SQLException {

        if (datos.prioridadId() != 4) return;

        var pago = datos.pagoInicial();
        Pago venta = pagos.Consultar.uno(c, ventaId);

        if (pago == null || pago.monto() == null ||
            pago.monto().compareTo(venta.total()) != 0)
            throw new IllegalStateException(
                "Los pedidos urgentes requieren el pago total."
            );

        if (pago.metodoPagoId() < 1 ||
            pago.metodoPagoId() > 3 || pago.empleadoId() <= 0)
            throw new IllegalStateException("Datos de pago incorrectos");

        if (pago.monto().signum() <= 0 ||
            pago.monto().compareTo(new BigDecimal("99999.99")) > 0)
            throw new IllegalStateException("Monto fuera del rango permitido");

        try (Statement s = c.createStatement()) {
            s.execute("""
                LOCK TABLE vanabby.pago_venta
                IN SHARE ROW EXCLUSIVE MODE
                """);
        }

        Liquidar.liquidar(c, venta, new DatosPago(
            ventaId, pago.metodoPagoId(), "total",
            pago.monto(), pago.empleadoId()
        ));

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.venta
            SET metodo_pago_id = ?, estado_venta_id = 3
            WHERE venta_id = ?
            """)) {

            p.setInt(1, pago.metodoPagoId());
            p.setInt(2, ventaId);
            p.executeUpdate();
        }
    }

    public static Pedido cambiarPrioridad(int id) throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (Statement s = c.createStatement()) {
                    s.execute("""
                        LOCK TABLE vanabby.pedido
                        IN SHARE ROW EXCLUSIVE MODE
                        """);
                }

                Pedido pedido = Consultar.uno(c, id);

                if (pedido.ventaId() == null)
                    throw new IllegalStateException("Venta no encontrada");

                Pago venta = pagos.Consultar.uno(c, pedido.ventaId());

                if (venta.estadoVentaId() != 3 ||
                    venta.saldo().signum() > 0)
                    throw new IllegalStateException(
                        "Liquida el pedido antes de cambiarlo a Urgente."
                    );

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.pedido
                    SET prioridad_id = 4
                    WHERE pedido_id = ?
                      AND estado_pedido_id NOT IN (6, 7)
                    """)) {

                    p.setInt(1, id);

                    if (p.executeUpdate() == 0)
                        throw new IllegalStateException(
                            "El pedido no puede cambiar de prioridad"
                        );
                }

                Pedido resultado = Consultar.uno(c, id);
                c.commit();
                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}

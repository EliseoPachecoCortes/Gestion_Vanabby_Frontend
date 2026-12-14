package pagos;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.NoSuchElementException;

public class Registrar {

    public static Pago registrar(DatosPago datos) throws SQLException {

        if (datos == null || datos.ventaId() <= 0 || datos.tipo() == null)
            throw new IllegalArgumentException("Datos incorrectos");

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (PreparedStatement p = c.prepareStatement("""
                    SELECT venta_id FROM vanabby.venta
                    WHERE venta_id = ? FOR UPDATE
                    """)) {

                    p.setInt(1, datos.ventaId());

                    try (ResultSet r = p.executeQuery()) {
                        if (!r.next())
                            throw new NoSuchElementException("Venta no encontrada");
                    }
                }

                Pago venta = Consultar.uno(c, datos.ventaId());

                if (venta.estadoVentaId() != 1 && venta.estadoVentaId() != 2)
                    throw new IllegalStateException("La venta no admite pagos");

                if (venta.saldo().signum() <= 0)
                    throw new IllegalStateException("La venta no tiene saldo");

                if (datos.tipo().equals("entrega")) {
                    if (venta.estadoVentaId() != 1)
                        throw new IllegalStateException("La venta ya tiene un anticipo");

                    c.commit();
                    return venta;
                }

                if (datos.metodoPagoId() == null ||
                    datos.metodoPagoId() < 1 || datos.metodoPagoId() > 3)
                    throw new IllegalArgumentException("Metodo de pago incorrecto");

                int estado;

                switch (datos.tipo()) {
                    case "anticipo" -> {
                        if (venta.estadoVentaId() != 1 ||
                            venta.pagado().signum() != 0)
                            throw new IllegalStateException("La venta ya tiene pagos");

                        anticipo(c, venta, datos);
                        estado = 2;
                    }

                    case "total", "liquidar" -> {
                        if (datos.monto() != null &&
                            datos.monto().compareTo(venta.saldo()) != 0)
                            throw new IllegalArgumentException("Monto distinto al saldo");

                        if (venta.saldo().compareTo(new BigDecimal("99999.99")) > 0)
                            throw new IllegalArgumentException("El monto no puede superar $99,999.99");

                        Liquidar.liquidar(c, venta, datos);
                        estado = 3;
                    }

                    default -> throw new IllegalArgumentException("Tipo de pago incorrecto");
                }

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.venta
                    SET metodo_pago_id = ?, estado_venta_id = ?
                    WHERE venta_id = ?
                    """)) {

                    p.setInt(1, datos.metodoPagoId());
                    p.setInt(2, estado);
                    p.setInt(3, venta.ventaId());
                    p.executeUpdate();
                }

                Pago resultado = Consultar.uno(c, venta.ventaId());
                c.commit();
                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    private static void anticipo(
        Connection c, Pago venta, DatosPago datos
    ) throws SQLException {

        BigDecimal monto = datos.monto();

        if (monto == null || monto.scale() > 2 ||
            monto.signum() <= 0 ||
            monto.compareTo(venta.total().multiply(new BigDecimal("0.30"))) < 0 ||
            monto.compareTo(venta.total().multiply(new BigDecimal("0.90"))) > 0)
            throw new IllegalArgumentException("El anticipo debe ser del 30% al 90%");

        if (monto.compareTo(new BigDecimal("99999.99")) > 0)
            throw new IllegalArgumentException("El monto no puede superar $99,999.99");

        try (PreparedStatement p = c.prepareStatement("""
            INSERT INTO vanabby.anticipo (
                anticipo_id, venta_id, cliente_id,
                monto_anticipo, monto_restante, fecha_registro,
                fecha_limite, estado_anticipo_id, metodo_pago_id
            )
            SELECT
                (SELECT COALESCE(MAX(anticipo_id), 0) + 1
                 FROM vanabby.anticipo),
                v.venta_id, v.cliente_id,
                ?, ?, LOCALTIMESTAMP,
                v.fecha_entrega_programada, 1, ?
            FROM vanabby.venta v
            WHERE v.venta_id = ?
            """)) {

            p.setBigDecimal(1, monto);
            p.setBigDecimal(2, venta.saldo().subtract(monto));
            p.setInt(3, datos.metodoPagoId());
            p.setInt(4, venta.ventaId());
            p.executeUpdate();
        }
    }
}

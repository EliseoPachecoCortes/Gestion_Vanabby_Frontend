package pagos;

import java.sql.*;

public class Liquidar {

    public static void liquidar(
        Connection c, Pago venta, DatosPago datos
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            INSERT INTO vanabby.pago_venta (
                pago_venta_id, venta_id, metodo_pago_id,
                monto, pagado_en, registrado_por
            ) VALUES (
                (SELECT COALESCE(MAX(pago_venta_id), 0) + 1
                 FROM vanabby.pago_venta),
                ?, ?, ?, LOCALTIMESTAMP, ?
            )
            """)) {

            p.setInt(1, venta.ventaId());
            p.setInt(2, datos.metodoPagoId());
            p.setBigDecimal(3, venta.saldo());
            p.setObject(4, datos.empleadoId());
            p.executeUpdate();
        }

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.anticipo
            SET monto_restante = 0, estado_anticipo_id = 2
            WHERE venta_id = ? AND estado_anticipo_id = 1
            """)) {

            p.setInt(1, venta.ventaId());
            p.executeUpdate();
        }
    }
}

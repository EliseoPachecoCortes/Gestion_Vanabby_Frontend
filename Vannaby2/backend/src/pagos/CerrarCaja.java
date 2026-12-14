package pagos;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.math.RoundingMode;

public class CerrarCaja {

    public record Datos(
        BigDecimal fondoInicial,
        BigDecimal conteoReal,
        BigDecimal fondoSiguiente,
        BigDecimal fondoContado
    ) {}

    private static BigDecimal importe(BigDecimal valor) {

        if (valor == null || valor.signum() < 0)
            throw new IllegalArgumentException("Importe incorrecto");

        try {
            return valor.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException("Importe con mas de dos decimales");
        }
    }

    public static ConsultarCorte.Estado registrar(
        int empleadoId, Datos d
    ) throws SQLException {

        if (d == null)
            throw new IllegalArgumentException("Datos incompletos");

        BigDecimal inicial = importe(d.fondoInicial());
        BigDecimal conteo = importe(d.conteoReal());
        BigDecimal siguiente = importe(d.fondoSiguiente());
        BigDecimal contado = importe(d.fondoContado());

        if (contado.compareTo(siguiente) != 0)
            throw new IllegalArgumentException(
                "El fondo contado no coincide con el elegido"
            );

        if (siguiente.compareTo(conteo) > 0)
            throw new IllegalArgumentException(
                "El fondo no puede superar el efectivo contado"
            );

        var resumen = Resumen.consultar();

        BigDecimal efectivo = (BigDecimal) resumen.get("efectivo");
        BigDecimal tarjeta = (BigDecimal) resumen.get("tarjeta");
        BigDecimal transferencia = (BigDecimal) resumen.get("transferencia");
        BigDecimal recibido = (BigDecimal) resumen.get("recibido");

        BigDecimal esperado = inicial.add(efectivo);
        BigDecimal diferencia = conteo.subtract(esperado);
        BigDecimal retiro = conteo.subtract(siguiente);

        String sql = """
            INSERT INTO vanabby.corte_caja (
                empleado_id, fondo_inicial, efectivo,
                tarjeta, transferencia, recibido,
                conteo_real, diferencia, fondo_siguiente, retiro
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement(sql)) {

            p.setInt(1, empleadoId);
            p.setBigDecimal(2, inicial);
            p.setBigDecimal(3, efectivo);
            p.setBigDecimal(4, tarjeta);
            p.setBigDecimal(5, transferencia);
            p.setBigDecimal(6, recibido);
            p.setBigDecimal(7, conteo);
            p.setBigDecimal(8, diferencia);
            p.setBigDecimal(9, siguiente);
            p.setBigDecimal(10, retiro);

            p.executeUpdate();
        }

        return ConsultarCorte.consultar();
    }
}

package pagos;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;

public class ConsultarCorte {

    public record Corte(
        int id,
        String fecha,
        String cerradoEn,
        int empleadoId,
        String responsable,
        BigDecimal fondoInicial,
        BigDecimal efectivo,
        BigDecimal tarjeta,
        BigDecimal transferencia,
        BigDecimal recibido,
        BigDecimal conteoReal,
        BigDecimal diferencia,
        BigDecimal fondoSiguiente,
        BigDecimal retiro
    ) {}

    public record Estado(String fecha, Corte ultimo) {}

    public static Estado consultar() throws SQLException {

        try (Connection c = Conexion.conectar()) {

            String fecha;

            try (Statement s = c.createStatement();
                 ResultSet r = s.executeQuery(
                     "SELECT CURRENT_DATE::text")) {
                r.next();
                fecha = r.getString(1);
            }

            String sql = """
                SELECT cc.*,
                       CONCAT_WS(' ', e.nombre,
                           e.ap_paterno, e.ap_materno) AS responsable
                FROM vanabby.corte_caja cc
                JOIN vanabby.empleado e
                    ON e.empleado_id = cc.empleado_id
                WHERE cc.fecha <= CURRENT_DATE
                ORDER BY cc.fecha DESC
                LIMIT 1
                """;

            try (PreparedStatement p = c.prepareStatement(sql);
                 ResultSet r = p.executeQuery()) {

                if (!r.next())
                    return new Estado(fecha, null);

                return new Estado(fecha, new Corte(
                    r.getInt("corte_caja_id"),
                    r.getString("fecha"),
                    r.getString("cerrado_en"),
                    r.getInt("empleado_id"),
                    r.getString("responsable"),
                    r.getBigDecimal("fondo_inicial"),
                    r.getBigDecimal("efectivo"),
                    r.getBigDecimal("tarjeta"),
                    r.getBigDecimal("transferencia"),
                    r.getBigDecimal("recibido"),
                    r.getBigDecimal("conteo_real"),
                    r.getBigDecimal("diferencia"),
                    r.getBigDecimal("fondo_siguiente"),
                    r.getBigDecimal("retiro")
                ));
            }
        }
    }
}

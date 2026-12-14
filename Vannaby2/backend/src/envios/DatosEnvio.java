package envios;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.sql.*;

public record DatosEnvio(
    int pedido_id,
    int direccion_id,
    Integer empleado_id,
    BigDecimal costo_envio,
    String fecha_salida,
    String fecha_entrega_real,
    String notas,
    BigDecimal latitud,
    BigDecimal longitud
) {
    public Timestamp fecha(String valor) {
        return valor == null || valor.isBlank()
            ? null
            : Timestamp.valueOf(LocalDateTime.parse(valor));
    }

    public void comprobar() {
        if (pedido_id <= 0 || direccion_id <= 0
            || costo_envio == null || costo_envio.signum() < 0) {
            throw new IllegalArgumentException("Datos incorrectos");
        }

        if ((latitud == null) != (longitud == null)
            || (latitud != null && (
                latitud.abs().compareTo(BigDecimal.valueOf(90)) > 0
                || longitud.abs().compareTo(BigDecimal.valueOf(180)) > 0
            ))) {
            throw new IllegalArgumentException("Coordenadas incorrectas");
        }

        Timestamp salida = fecha(fecha_salida);
        Timestamp entrega = fecha(fecha_entrega_real);

        if (salida != null && empleado_id == null)
            throw new IllegalArgumentException("Empleado requerido");

        if (entrega != null
            && (salida == null || entrega.before(salida))) {
            throw new IllegalArgumentException("Fechas incorrectas");
        }
    }

    public void parametros(PreparedStatement p) throws SQLException {
        p.setInt(1, pedido_id);
        p.setInt(2, direccion_id);
        p.setObject(3, empleado_id, Types.INTEGER);
        p.setBigDecimal(4, costo_envio);
        p.setTimestamp(5, fecha(fecha_salida));
        p.setTimestamp(6, fecha(fecha_entrega_real));
        p.setString(7, notas);
        p.setBigDecimal(8, latitud);
        p.setBigDecimal(9, longitud);
    }
}

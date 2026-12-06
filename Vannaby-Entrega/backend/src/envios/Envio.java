package envios;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Envio(
    int envio_id,
    int pedido_id,
    int direccion_id,
    Integer empleado_id,
    BigDecimal costo_envio,
    LocalDateTime fecha_salida,
    LocalDateTime fecha_entrega_real,
    String notas,
    String cliente,
    String telefono,
    String direccion,
    String empleado,
    String estado
) {}

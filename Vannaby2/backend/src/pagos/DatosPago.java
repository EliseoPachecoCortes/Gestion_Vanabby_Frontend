package pagos;

import java.math.BigDecimal;

public record DatosPago(
    int ventaId,
    Integer metodoPagoId,
    String tipo,
    BigDecimal monto,
    Integer empleadoId
) {}

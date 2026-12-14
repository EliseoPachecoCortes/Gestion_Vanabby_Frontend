package pagos;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Pago(
    int ventaId,
    Integer pedidoId,
    Integer clienteId,
    String cliente,
    LocalDateTime fecha,
    Integer metodoPagoId,
    String metodo,
    int estadoVentaId,
    String estado,
    BigDecimal total,
    BigDecimal pagado,
    BigDecimal saldo
) {}

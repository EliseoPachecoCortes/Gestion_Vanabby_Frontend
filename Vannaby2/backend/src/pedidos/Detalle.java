package pedidos;

import java.math.BigDecimal;

public record Detalle(
    int productoId,
    int cantidad,
    BigDecimal precioUnitario
) {}

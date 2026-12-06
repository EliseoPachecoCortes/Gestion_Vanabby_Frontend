package pedidos;

import java.math.BigDecimal;

public record Envio(
    int envioId,
    Integer direccionId,
    BigDecimal costoEnvio
) {}

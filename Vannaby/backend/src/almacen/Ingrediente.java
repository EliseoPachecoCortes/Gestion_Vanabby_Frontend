package almacen;

import java.math.BigDecimal;

public record Ingrediente(
    int ingredienteId,
    String nombre,
    int unidadMedidaId,
    BigDecimal costoPorUnidad,
    String categoria,
    BigDecimal stockMinimo,
    BigDecimal existencia,
    String proximaCaducidad
) {}

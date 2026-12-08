package produccion;

import java.math.BigDecimal;
import java.util.List;

public record Producto(
    int productoId,
    String nombre,
    Integer recetaId,
    Integer rendimiento,
    Integer tiempoMin,
    List<Insumo> ingredientes,
    List<String> pasos
) {
    public record Insumo(
        int ingredienteId,
        String nombre,
        String unidad,
        BigDecimal cantidad,
        BigDecimal vigente
    ) {}
}

package recetas;

import java.math.BigDecimal;
import java.util.List;

public record DatosReceta(
    int productoId,
    int rendimiento,
    int tiempoMin,
    List<Ingrediente> ingredientes,
    List<String> pasos
) {
    public record Ingrediente(
        int ingredienteId,
        BigDecimal cantidad
    ) {}
}

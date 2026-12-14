package productos;

import java.math.BigDecimal;

public record DatosProducto(
    String sku,
    String nombre,
    String descripcion,
    int categoriaId,
    BigDecimal precio,
    int tiempoPreparacionMin,
    int stockDisponible,
    int stockMinimo,
    String imagenBase64
) {}

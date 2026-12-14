package productos;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Producto(
    int productoId,
    String sku,
    String nombre,
    String descripcion,
    Integer categoriaId,
    String nombreCategoria,
    BigDecimal precio,
    Integer tiempoPreparacionMin,
    String imagen,
    LocalDateTime creadoEn,
    Integer invProductoId,
    Integer stockDisponible,
    Integer stockMinimo,
    LocalDateTime actualizadoEn,
    boolean activo
) {}

export type Identificador = string | number;

export interface Categoria {
  categoria_id: Identificador;
  nombre_categoria: string;
}

export interface InventarioProducto {
  inv_producto_id?: Identificador | null;
  stock_disponible?: string | number | null;
  stock_minimo?: string | number | null;
  actualizado_en?: string | null;
}

export interface Producto {
  producto_id: Identificador;
  sku?: string | null;
  nombre?: string | null;
  descripcion?: string | null;
  categoria_id?: Identificador | null;
  categoria?: Categoria | null;
  nombre_categoria?: string | null;
  precio?: string | number | null;
  tiempo_preparacion_min?: string | number | null;
  imagen?: string | null;
  creado_en?: string | null;
  inventario_producto?: InventarioProducto | null;
  inventario?: InventarioProducto | null;
  inv_producto_id?: Identificador | null;
  stock_disponible?: string | number | null;
  stock_minimo?: string | number | null;
  actualizado_en?: string | null;
}

export type CampoInventario = keyof InventarioProducto;

export function mostrarTexto(valor: unknown): string {
  return valor === null || valor === undefined || valor === ''
    ? 'No especificado'
    : String(valor);
}

export function mostrarMoneda(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '' || !Number.isFinite(Number(valor))) {
    return 'Sin precio';
  }

  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor));
}

export function inventarioProducto(producto: Producto): InventarioProducto | null {
  return producto.inventario_producto ?? producto.inventario ?? null;
}

export function datoInventario(producto: Producto, atributo: CampoInventario): unknown {
  return producto[atributo as keyof Producto]
    ?? inventarioProducto(producto)?.[atributo]
    ?? null;
}

export function categoriaId(producto: Producto): string {
  return String(producto.categoria_id ?? producto.categoria?.categoria_id ?? '');
}

export function categoriaNombre(producto: Producto, categorias: Categoria[]): string {
  if (producto.nombre_categoria) {
    return producto.nombre_categoria;
  }
  if (producto.categoria?.nombre_categoria) {
    return producto.categoria.nombre_categoria;
  }

  const identificador = categoriaId(producto);
  return categorias.find((categoria) => String(categoria.categoria_id) === identificador)?.nombre_categoria
    ?? 'Sin categoría';
}

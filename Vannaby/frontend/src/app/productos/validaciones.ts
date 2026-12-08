import {
  Errores,
  LIMITES,
  codigoValido,
  excede,
  primerError,
  validarCampo,
  validarObligatorio,
  validarIdentificador,
  validarEntero,
  validarImporte,
  validarNombreComercial,
  validarTexto,
} from '../core/utils/validaciones';

interface DatosProducto {
  sku: string;
  nombre: string;
  descripcion: string;
  categoria_id: string;
  precio: string | number;
  tiempo_preparacion_min: string | number;
  stock_disponible: string | number;
  stock_minimo: string | number;
}

const vacio = (valor: unknown): boolean => valor === '' || valor === null || valor === undefined;

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'] as const;
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

function espaciosInvalidos(valor: string): boolean {
  return /^\s|\s$| {2,}|\t/u.test(valor);
}

function coincideFirma(tipo: string, bytes: Uint8Array): boolean {
  if (tipo === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (tipo === 'image/png') {
    return bytes.length >= 8 &&
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
        .every((byte, indice) => bytes[indice] === byte);
  }

  return tipo === 'image/webp' && bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
}

/** Valida tamaño, MIME, firma y que el navegador pueda decodificar la imagen. */
export async function validarImagenProducto(archivo?: File): Promise<string> {
  if (!archivo) return '';

  if (archivo.size === 0) return 'La imagen seleccionada está vacía.';
  if (!TIPOS_IMAGEN.includes(archivo.type as typeof TIPOS_IMAGEN[number])) {
    return 'Selecciona una imagen JPG, PNG o WebP.';
  }
  if (archivo.size > TAMANO_MAXIMO_IMAGEN) return 'La imagen no debe superar los 5 MB.';

  try {
    const bytes = new Uint8Array(await archivo.slice(0, 12).arrayBuffer());
    if (!coincideFirma(archivo.type, bytes)) {
      return 'El contenido del archivo no coincide con el formato de imagen indicado.';
    }

    const imagen = await createImageBitmap(archivo);
    const dimensionesValidas = imagen.width > 0 && imagen.height > 0;
    imagen.close();

    return dimensionesValidas ? '' : 'La imagen no tiene dimensiones válidas.';
  } catch {
    return 'El archivo no contiene una imagen válida o está dañado.';
  }
}

export function validarProductoCampos(d: DatosProducto): Errores {
  const e: Errores = {};

  validarCampo(e, 'sku',
    [!validarObligatorio(d.sku), 'El SKU es obligatorio.'],
    [/\s/u.test(d.sku), 'El SKU no debe contener espacios.'],
    [!codigoValido(d.sku, LIMITES.sku),
      `El SKU admite hasta ${LIMITES.sku} caracteres: letras, números, guiones y guiones bajos.`]);

  validarCampo(e, 'nombre',
    [!validarObligatorio(d.nombre), 'El nombre del producto es obligatorio.'],
    [espaciosInvalidos(d.nombre), 'El nombre contiene espacios innecesarios.'],
    [!validarNombreComercial(d.nombre), 'El nombre del producto contiene caracteres no permitidos.'],
    [excede(d.nombre, LIMITES.nombreProducto),
      `El nombre no debe superar ${LIMITES.nombreProducto} caracteres.`]);

  validarCampo(e, 'descripcion',
    [!validarObligatorio(d.descripcion), 'La descripción es obligatoria.'],
    [espaciosInvalidos(d.descripcion), 'La descripción contiene espacios innecesarios.'],
    [!validarTexto(d.descripcion) || !/[\p{L}0-9]/u.test(d.descripcion),
      'La descripción debe contener información válida.'],
    [excede(d.descripcion, LIMITES.descripcion),
      `La descripción no debe superar ${LIMITES.descripcion} caracteres.`]);

  validarCampo(e, 'precio',
    [vacio(d.precio), 'El precio es obligatorio.'],
    [/\s/u.test(String(d.precio)) || !validarImporte(d.precio),
      'El precio debe ser un número no negativo con hasta dos decimales y un máximo de 9999999.99.']);

  validarCampo(e, 'tiempo_preparacion_min',
    [vacio(d.tiempo_preparacion_min), 'El tiempo de preparación es obligatorio.'],
    [/\s/u.test(String(d.tiempo_preparacion_min)) ||
      !validarEntero(d.tiempo_preparacion_min, 0, LIMITES.tiempoPreparacionMax),
      'El tiempo de preparación debe ser un número entero entre 0 y 1000000.']);

  validarCampo(e, 'stock_disponible',
    [vacio(d.stock_disponible), 'El stock disponible es obligatorio.'],
    [/\s/u.test(String(d.stock_disponible)) ||
      !validarEntero(d.stock_disponible, 0, LIMITES.stockMax),
      'El stock disponible debe ser un número entero entre 0 y 1000000.']);

  validarCampo(e, 'stock_minimo',
    [vacio(d.stock_minimo), 'El stock mínimo es obligatorio.'],
    [/\s/u.test(String(d.stock_minimo)) ||
      !validarEntero(d.stock_minimo, 0, LIMITES.stockMax),
      'El stock mínimo debe ser un número entero entre 0 y 1000000.']);

  validarCampo(e, 'categoria_id',
    [!validarObligatorio(d.categoria_id), 'Debes seleccionar una categoría.'],
    [!validarIdentificador(d.categoria_id), 'La categoría no es válida.']);

  return e;
}

export function validarProducto(datos: DatosProducto): string {
  return primerError(validarProductoCampos(datos));
}

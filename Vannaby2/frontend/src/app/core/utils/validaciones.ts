export const APLICAR_LIMITES = true;
export const LIMITES = {
  nombre: 80,
  apellido: 60,
  correo: 120,
  alias: 40,
  calle: 150,
  numero: 20,
  colonia: 100,
  ciudad: 80,
  estado: 80,
  sku: 30,
  nombreProducto: 150,
  descripcion: 500,
  nombreInsumo: 100,
  nombreProveedor: 150,
  razonSocial: 150,
  notas: 500,
  comentario: 255,
  referencia: 100,
  lote: 50,
  busqueda: 100,
  folio: 30,
  correoMaximo: 254,
  importeMax: 9_999_999.99,
  enteroMax: 1_000_000,
  cantidadPedido: 10_000,
  lineasMax: 50,
  copiasMax: 10,
  copiasMin: 1,
  cantidadMin: 1,
  montoMin: 0.01,
  stockMax: 1_000_000,
  tiempoPreparacionMax: 1_000_000,
  cantidadInsumoMax: 9_999_999.99,
  usuario: 50,
  usuarioMin: 3,
  claveMin: 6,
  claveMax: 128,
  anioMin: 2000,
  anioMax: 2100,
} as const;

/** Errores de un formulario por campo: { campo: mensaje }. Vacío = formulario válido. */
export type Errores = Record<string, string>;

/** Primer error (compatibilidad con los validadores que devuelven un solo mensaje). */
export function primerError(errores: Errores): string {
  return Object.values(errores)[0] ?? '';
}

/** Todos los errores en un solo texto, para las zonas de mensaje que ya existen. */
export function mensajeDeErrores(errores: Errores): string {
  return Object.values(errores).join(' ');
}

/** Igualdad para detectar duplicados: sin distinguir mayúsculas ni espacios en los extremos. */
export function mismoTexto(a: string | null | undefined, b: string | null | undefined): boolean {
  return limpiarTexto(a).toLocaleLowerCase('es') === limpiarTexto(b).toLocaleLowerCase('es');
}

/** Normaliza (NFC) y recorta extremos. Se evalúa y se envía el mismo texto limpio. */
export function limpiarTexto(valor: string | null | undefined): string {
  return (valor ?? '').normalize('NFC').trim();
}

export function excede(valor: string | null | undefined, maximo: number): boolean {
  return APLICAR_LIMITES && limpiarTexto(valor).length > maximo;
}

/** true si el campo trae algo, aunque sea solo espacios (para campos numéricos opcionales: los espacios sí son error). */
export function hayTexto(valor: string | null | undefined): boolean {
  return valor !== null && valor !== undefined && valor !== '';
}

/** Código alfanumérico (SKU, lote, referencia): letras, números, guion y guion bajo, con longitud máxima. */
export function codigoValido(valor: string, maximo: number): boolean {
  return /^[A-Za-z0-9_-]+$/.test(limpiarTexto(valor)) && !excede(valor, maximo);
}

export function validarObligatorio(valor: string): boolean {
  return limpiarTexto(valor).length > 0;
}

/** Exactamente 10 dígitos: sin espacios, letras ni signos (no se recorta). */
export function validarTelefono(valor: string): boolean {
  return /^[0-9]{10}$/.test(valor ?? '');
}

/** Exactamente 5 dígitos: sin espacios, letras ni signos (no se recorta). */
export function validarCodigoPostal(valor: string): boolean {
  return /^[0-9]{5}$/.test(valor ?? '');
}

/** Nombres de personas y lugares: letras (con acentos y marcas combinantes), espacio, ' ’ . - */
export function validarNombre(valor: string): boolean {
  const t = limpiarTexto(valor);
  return /^[\p{L}\p{M} '’.-]+$/u.test(t) && /\p{L}/u.test(t);
}

/** Nombres de productos, insumos, proveedores y razones sociales (admite dígitos y & / # + % ( )). */
export function validarNombreComercial(valor: string): boolean {
  const t = limpiarTexto(valor);
  return /^[\p{L}\p{M}0-9 .,'’()&\/#+%-]+$/u.test(t) && /\p{L}/u.test(t);
}

/**
 * Calle: una calle puede no llevar número ("Calle Hidalgo", "Camino Real S/N"). Exige al menos una letra;
 * admite acentos, ñ, dígitos opcionales, espacios y . , - # / ' ’. Rechaza cualquier otro símbolo.
 */
export function validarCalle(valor: string): boolean {
  const t = limpiarTexto(valor);
  return /^[\p{L}\p{M}0-9 .,'’#\/-]+$/u.test(t) && /\p{L}/u.test(t);
}

export function validarDireccion(valor: string): boolean {
  const t = limpiarTexto(valor);
  return /^[\p{L}\p{M}0-9 .,'’#\/()&:;°+-]+$/u.test(t)
    && /[\p{L}0-9]/u.test(t);
}

/** true si el texto empieza o termina con espacios (el correo no debe tenerlos). */
export function tieneEspaciosEnExtremos(valor: string): boolean {
  return valor !== valor.trim();
}

/** Correo usuario@dominio.ext: sin espacios en los extremos, sin '..', máximo 254 caracteres. */
export function validarCorreo(valor: string): boolean {
  return !tieneEspaciosEnExtremos(valor)
    && valor.length <= LIMITES.correoMaximo
    && /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]{1,64}(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/.test(valor);
}

/** RFC con fecha de nacimiento/constitución coherente (mes 01-12, día 01-31). No se verifica ante el SAT. */
export function validarRFC(valor: string): boolean {
  return /^[A-ZÑ&]{3,4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{3}$/i
    .test(limpiarTexto(valor));
}

export function validarIdentificador(valor: unknown): boolean {
  if (typeof valor !== 'number' && typeof valor !== 'string') {
    return false;
  }

  if (!/^[0-9]+$/.test(String(valor))) {
    return false;
  }

  return Number.isSafeInteger(Number(valor)) && Number(valor) > 0;
}


export function validarEntero(valor: unknown, minimo = 0, maximo: number = LIMITES.enteroMax): boolean {
  if (typeof valor !== 'number' && typeof valor !== 'string') {
    return false;
  }

  return /^[0-9]+$/.test(String(valor))
    && Number.isSafeInteger(Number(valor))
    && Number(valor) >= minimo
    && Number(valor) <= (APLICAR_LIMITES ? maximo : Infinity);
}

export function validarDecimal(valor: unknown, minimo = 0, maximo: number = LIMITES.importeMax): boolean {
  if (typeof valor !== 'number' && typeof valor !== 'string') {
    return false;
  }

  return /^[0-9]+(\.[0-9]{1,4})?$/.test(String(valor))
    && Number.isFinite(Number(valor))
    && Number(valor) >= minimo
    && Number(valor) <= (APLICAR_LIMITES ? maximo : Infinity);
}


export function validarFecha(valor: string, anioMin: number = LIMITES.anioMin, anioMax: number = LIMITES.anioMax): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(valor)) {
    return false;
  }

  const fecha = new Date(valor + 'T00:00:00Z');
  const anio = Number(valor.slice(0, 4));

  return Number.isFinite(fecha.getTime())
    && fecha.toISOString().slice(0, 10) === valor
    && anio >= anioMin
    && anio <= anioMax;
}

export function validarFechaHora(valor: string): boolean {
  return /^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$/.test(valor)
    && validarFecha(valor.slice(0, 10));
}

/** Texto libre (notas, descripciones, comentarios). Admite saltos de línea; no admite < > { } [ ] \ | ^ ~ ` . */
export function validarTexto(valor: string): boolean {
  return /^[\p{L}\p{M}0-9 .,;:!?¡¿'’"“”()%&\/#$+@°–—…\n\r-]+$/u.test(limpiarTexto(valor));
}


export function validarImporte(valor: unknown, minimo = 0, maximo: number = LIMITES.importeMax): boolean {
  return validarDecimal(valor, minimo, maximo)
    && /^[0-9]+(\.[0-9]{1,2})?$/.test(String(valor));
}

/**
 * Asigna al campo el mensaje de la primera regla que falla, en el orden recibido.
 * Cada regla es [condición de error, mensaje]. Si ninguna falla, el campo queda sin error.
 */
export function validarCampo(
  errores: Errores,
  campo: string,
  ...reglas: Array<[boolean, string]>
): void {
  const falla = reglas.find(([hayError]) => hayError);

  if (falla) {
    errores[campo] = falla[1];
  }
}

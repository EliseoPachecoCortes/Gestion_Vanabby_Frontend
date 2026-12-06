import { PagoFormulario } from './models/pago.model';

import {
  Errores,
  LIMITES,
  codigoValido,
  excede,
  primerError,
  validarCampo,
  validarIdentificador,
  validarImporte,
  validarEntero,
  validarFecha,
  validarObligatorio,
  validarNombreComercial,
  validarRFC,
} from '../core/utils/validaciones';

const vacio = (valor: unknown): boolean =>
  valor === '' || valor === null || valor === undefined;

function rfcValido(valor: string): boolean {
  if (/\s/u.test(valor) || !validarRFC(valor)) return false;

  const partes = /^[A-ZÑ&]{3,4}([0-9]{2})([0-9]{2})([0-9]{2})[A-Z0-9]{3}$/iu.exec(valor);

  if (!partes) return false;

  const anio = 2000 + Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);

  const fecha = new Date(Date.UTC(anio, mes - 1, dia));

  return fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia;
}

export function validarPagoCampos(
  d: PagoFormulario,
  metodo: string,
  saldo: unknown
): Errores {
  const e: Errores = {};

  validarCampo(e, 'venta_id',
    [!validarObligatorio(d.venta_id), 'La venta es obligatoria.'],
    [!validarIdentificador(d.venta_id), 'La venta seleccionada no es válida.']);

  validarCampo(e, 'metodo_pago_id',
    [!validarObligatorio(d.metodo_pago_id), 'El método de pago es obligatorio.'],
    [!validarIdentificador(d.metodo_pago_id), 'El método de pago seleccionado no es válido.']);

  validarCampo(e, 'monto',
    [vacio(d.monto), 'El monto del pago es obligatorio.'],
    [!validarImporte(d.monto, LIMITES.montoMin),
      'El monto debe estar entre 0.01 y 9999999.99, con hasta dos decimales.'],
    [vacio(saldo), 'No se conoce el saldo pendiente de la venta.'],
    [!validarImporte(saldo), 'El saldo de la venta no es válido.'],
    [Number(d.monto) > Number(saldo),
      'El pago no puede superar el saldo pendiente.']);

  if (metodo === 'efectivo') {
    validarCampo(e, 'efectivo_recibido',
      [vacio(d.efectivo_recibido), 'El efectivo recibido es obligatorio.'],
      [!validarImporte(d.efectivo_recibido),
        'Introduce una cantidad de efectivo válida.'],
      [Number(d.efectivo_recibido) < Number(d.monto),
        'El efectivo recibido es insuficiente.']);
  }

  if (metodo === 'transferencia') {
    validarCampo(e, 'referencia_transferencia',
      [!validarObligatorio(d.referencia_transferencia),
        'La referencia de transferencia es obligatoria.'],
      [/\s/u.test(d.referencia_transferencia),
        'La referencia de transferencia no debe contener espacios.'],
      [!codigoValido(d.referencia_transferencia, LIMITES.referencia),
        'La referencia admite hasta 100 caracteres: letras, números, guiones y guiones bajos.']);
  }

  validarCampo(e, 'requiere_factura',
    [typeof d.requiere_factura !== 'boolean',
      'La opción de facturación no es válida.']);

  if (d.requiere_factura === true) {
    validarCampo(e, 'rfc',
      [!validarObligatorio(d.rfc), 'El RFC es obligatorio.'],
      [!rfcValido(d.rfc), 'El formato o la fecha del RFC no es válido.']);

    validarCampo(e, 'razon_social',
      [!validarObligatorio(d.razon_social),
        'El nombre o razón social es obligatorio.'],
      [/^\s|\s$| {2,}|\t/u.test(d.razon_social),
        'La razón social contiene espacios innecesarios.'],
      [!validarNombreComercial(d.razon_social),
        'El nombre o razón social contiene caracteres no permitidos.'],
      [excede(d.razon_social, LIMITES.razonSocial),
        `La razón social no debe superar los ${LIMITES.razonSocial} caracteres.`]);

    validarCampo(e, 'uso_cfdi',
      [!['G03', 'S01'].includes(d.uso_cfdi),
        'Selecciona un uso de CFDI válido.']);
  }

  return e;
}

export function validarPago(
  datos: PagoFormulario,
  metodo: string,
  saldo: unknown
): string {
  return primerError(validarPagoCampos(datos, metodo, saldo));
}

interface DatosExportacion {
  fecha_desde: string;
  fecha_hasta: string;
  formato_exportacion: string;
  cliente: boolean;
  estado_venta: boolean;
  pedido: boolean;
  monto: boolean;
  fecha: boolean;
  indicadores: boolean;
  metodo_pago: boolean;
}

export function validarExportacionCampos(d: DatosExportacion): Errores {
  const e: Errores = {};

  validarCampo(e, 'fecha_desde',
    [!validarFecha(d.fecha_desde), 'La fecha inicial es obligatoria y debe ser válida.']);

  validarCampo(e, 'fecha_hasta',
    [!validarFecha(d.fecha_hasta), 'La fecha final es obligatoria y debe ser válida.'],
    [d.fecha_desde > d.fecha_hasta, 'La fecha inicial no puede ser posterior a la final.']);

  validarCampo(e, 'formato_exportacion',
    [!['pdf', 'xlsx', 'csv'].includes(d.formato_exportacion), 'Selecciona un formato válido.']);

  validarCampo(e, 'datos',
    [![d.cliente, d.estado_venta, d.pedido, d.monto, d.fecha, d.indicadores, d.metodo_pago].some(v => v === true),
      'Selecciona al menos un dato para exportar.']);

  return e;
}

export function validarExportacion(datos: DatosExportacion): string {
  return primerError(validarExportacionCampos(datos));
}

export function validarTicketCampos(
  impresora: string,
  copias: unknown,
  papel: string
): Errores {
  const e: Errores = {};

  validarCampo(e, 'impresora',
    [!['termica', 'estandar'].includes(impresora), 'Selecciona una impresora válida.']);

  validarCampo(e, 'copias',
    [!validarEntero(copias, LIMITES.copiasMin, LIMITES.copiasMax), `La cantidad de copias debe ser un entero de ${LIMITES.copiasMin} a ${LIMITES.copiasMax}.`]);

  validarCampo(e, 'papel',
    [!['58', '80'].includes(papel), 'Selecciona un tamaño de papel válido.']);

  return e;
}

export function validarTicket(
  impresora: string,
  copias: unknown,
  papel: string
): string {
  return primerError(validarTicketCampos(impresora, copias, papel));
}

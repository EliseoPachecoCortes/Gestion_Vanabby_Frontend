import { EnvioFormulario } from './models/envio.model';

import {
  Errores,
  LIMITES,
  excede,
  primerError,
  validarCampo,
  validarIdentificador,
  validarImporte,
  validarFechaHora,
  validarObligatorio,
  validarTexto,
} from '../core/utils/validaciones';

const vacio = (valor: unknown): boolean => valor === '' || valor === null || valor === undefined;

function validarNotas(e: Errores, notas: string): void {
  validarCampo(e, 'notas',
    [notas !== '' && !validarObligatorio(notas),
      'Las notas no pueden contener solamente espacios.'],
    [notas !== '' && /^\s|\s$| {2,}|\t/u.test(notas),
      'Las notas contienen espacios innecesarios.'],
    [notas !== '' && (!validarTexto(notas) || !/[\p{L}0-9]/u.test(notas)),
      'Las notas contienen caracteres no permitidos o información inválida.'],
    [excede(notas, LIMITES.notas),
      `Las notas no deben superar los ${LIMITES.notas} caracteres.`]);
}

export function validarEnvioCampos(d: EnvioFormulario, editando: boolean): Errores {
  const e: Errores = {};

  validarCampo(e, 'envio_id',
    [editando && !validarIdentificador(d.envio_id),
      'El identificador del envío no es válido.']);

  validarCampo(e, 'pedido_id',
    [!validarObligatorio(d.pedido_id), 'El pedido es obligatorio.'],
    [!validarIdentificador(d.pedido_id), 'El pedido seleccionado no es válido.']);

  validarCampo(e, 'direccion_id',
    [!validarObligatorio(d.direccion_id), 'La dirección es obligatoria.'],
    [!validarIdentificador(d.direccion_id), 'La dirección seleccionada no es válida.']);

  validarCampo(e, 'empleado_id',
    [(!!d.fecha_salida || !!d.fecha_entrega_real) && vacio(d.empleado_id),
      'El empleado responsable es obligatorio cuando el envío inicia su recorrido.'],
    [!vacio(d.empleado_id) && !validarIdentificador(d.empleado_id),
      'El empleado seleccionado no es válido.']);

  validarCampo(e, 'costo_envio',
    [vacio(d.costo_envio), 'El costo de envío es obligatorio.'],
    [/\s/u.test(String(d.costo_envio)) || !validarImporte(d.costo_envio),
      'El costo de envío debe ser un número no negativo con hasta dos decimales y un máximo de 9999999.99.']);

  validarCampo(e, 'fecha_salida',
    [!vacio(d.empleado_id) && vacio(d.fecha_salida),
      'La fecha de salida es obligatoria al asignar un empleado responsable.'],
    [!vacio(d.fecha_salida) && !validarFechaHora(d.fecha_salida),
      'La fecha de salida no es válida.']);

  validarCampo(e, 'fecha_entrega_real',
    [!vacio(d.fecha_entrega_real) && !validarFechaHora(d.fecha_entrega_real),
      'La fecha de entrega no es válida.'],
    [!!d.fecha_entrega_real && !d.fecha_salida,
      'Registra primero la fecha de salida.'],
    [!!d.fecha_entrega_real && d.fecha_entrega_real < d.fecha_salida,
      'La entrega no puede ser anterior a la salida.']);

  validarNotas(e, d.notas);

  return e;
}

export function validarEnvio(datos: EnvioFormulario, editando: boolean): string {
  return primerError(validarEnvioCampos(datos, editando));
}

export function validarEstadoEnvioCampos(
  id: unknown,
  datos: { estado: string; notas: string }
): Errores {
  const e: Errores = {};

  validarCampo(e, 'envio_id',
    [!validarIdentificador(id), 'El identificador del envío no es válido.']);

  validarCampo(e, 'estado',
    [!['Pendiente', 'En camino', 'Entregado'].includes(datos.estado), 'El estado es obligatorio: selecciona un estado válido.']);

  validarNotas(e, datos.notas);

  return e;
}

export function validarEstadoEnvio(
  id: unknown,
  datos: { estado: string; notas: string }
): string {
  return primerError(validarEstadoEnvioCampos(id, datos));
}

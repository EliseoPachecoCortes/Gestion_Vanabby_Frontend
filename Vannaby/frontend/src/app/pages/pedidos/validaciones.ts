import {
  ClientePedido,
  ProductoPedido,
  PedidoForm,
  Pedido,
  CancelacionForm,
  MOTIVOS_CANCELACION,
} from '../../core/models/pedidos.models';

import {
  Errores,
  LIMITES,
  excede,
  primerError,
  validarCampo,
  validarIdentificador,
  validarEntero,
  validarImporte,
  validarFecha,
  validarTexto,
} from '../../core/utils/validaciones';

// Los catálogos los entrega PedidosService (mock hoy, backend después): se pasan como parámetro.

export function prioridadDisponible(valor: string, catalogo: string[]): boolean {
  return catalogo.includes(valor);
}

export function estadoDisponible(valor: string, catalogo: string[]): boolean {
  return catalogo.includes(valor);
}

export function validarProductoPedido(
  producto: ProductoPedido | undefined,
  cantidad: unknown
): string {

  if (!producto || !validarIdentificador(producto.id)) {
    return 'Selecciona un producto válido.';
  }

  if (!validarEntero(cantidad, LIMITES.cantidadMin, LIMITES.cantidadPedido)) {
    return `La cantidad debe ser un entero de ${LIMITES.cantidadMin} a ${LIMITES.cantidadPedido}.`;
  }

  if (!validarImporte(producto.precio)) {
    return 'El precio del producto no es válido.';
  }

  return '';
}

export function validarPedido(
  datos: PedidoForm,
  clientes: ClientePedido[],
  productos: ProductoPedido[],
  prioridades: string[],
  fechaMinima: string
): Record<string, string> {

  const errores: Record<string, string> = {};

  const cliente = clientes.find(c => c.id === datos.clienteId);

  if (!validarIdentificador(datos.clienteId) || !cliente) {
    errores['cliente'] = 'Selecciona un cliente válido.';
  }

  if (!['A domicilio', 'Recoger en tienda'].includes(datos.modalidad)) {
    errores['modalidad'] = 'Selecciona una modalidad válida.';
  }

  if (datos.modalidad === 'A domicilio' && cliente &&
      !validarIdentificador(cliente.direccionId)) {
    errores['modalidad'] = 'El cliente no tiene una dirección de entrega válida.';
  }

  if (!validarFecha(datos.fecha)) {
    errores['fecha'] = 'Introduce una fecha válida.';
  } else if (fechaMinima && datos.fecha < fechaMinima) {
    errores['fecha'] = 'La fecha de entrega no puede estar en el pasado.';
  }

  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(datos.hora)) {
    errores['hora'] = 'Introduce una hora válida.';
  }

  // La prioridad se valida contra el catálogo recibido (prioridades), no contra el mock.
  if (!prioridades.includes(datos.prioridad)) {
    errores['prioridad'] = 'Selecciona una prioridad válida.';
  }

  if (!datos.items.length) {
    errores['items'] = 'Agrega al menos un producto.';
  } else if (datos.items.length > LIMITES.lineasMax) {
    errores['items'] = `El pedido no puede tener más de ${LIMITES.lineasMax} productos.`;
  }

  const ids = new Set<number>();

  for (const item of datos.items) {
    const producto = productos.find(p => p.id === item.productoId);
    const error = validarProductoPedido(producto, item.cantidad);

    if (error) {
      errores['items'] = error;
      break;
    }

    if (ids.has(item.productoId) || !validarImporte(item.precio)) {
      errores['items'] = 'Hay productos duplicados o precios inválidos.';
      break;
    }

    ids.add(item.productoId);
  }

  return errores;
}

export function validarCancelacionCampos(
  pedido: Pedido,
  datos: CancelacionForm
): Errores {
  const e: Errores = {};

  validarCampo(e, 'pedido',
    [!validarIdentificador(pedido.id) || pedido.estado === 'Cancelado', 'El pedido no se puede cancelar.']);

  validarCampo(e, 'motivo',
    [!MOTIVOS_CANCELACION.some(m => m === datos.motivo), 'El motivo es obligatorio: selecciona un motivo de cancelación válido.']);

  validarCampo(e, 'comentario',
    [!!datos.comentario && !validarTexto(datos.comentario), 'El comentario contiene caracteres no permitidos.'],
    [excede(datos.comentario ?? '', LIMITES.comentario), `El comentario no debe superar los ${LIMITES.comentario} caracteres.`]);

  return e;
}

export function validarCancelacion(
  pedido: Pedido,
  datos: CancelacionForm
): string {
  return primerError(validarCancelacionCampos(pedido, datos));
}

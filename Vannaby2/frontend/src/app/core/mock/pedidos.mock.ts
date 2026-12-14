import { ClienteApi, EstadoPedidoApi, PedidoApi, PrioridadApi, ProductoApi } from '../models/pedidos.models';

export const estadosPedidoMock: EstadoPedidoApi[] = [
  { estadoPedidoId: 1, nombreEstado: 'Pendiente' }, { estadoPedidoId: 2, nombreEstado: 'En preparación' },
  { estadoPedidoId: 3, nombreEstado: 'En reparto' }, { estadoPedidoId: 4, nombreEstado: 'Entregado' },
  { estadoPedidoId: 5, nombreEstado: 'Cancelado' },
];
export const prioridadesMock: PrioridadApi[] = [
  { prioridadId: 1, nombrePrioridad: 'Urgente' }, { prioridadId: 2, nombrePrioridad: 'Normal' }, { prioridadId: 3, nombrePrioridad: 'No urgente' },
];
export const productosMock: ProductoApi[] = [
  { productoId: 1, nombre: 'Pastel de Chocolate', precio: 350 }, { productoId: 2, nombre: 'Galletas de Vainilla', precio: 90 },
  { productoId: 3, nombre: 'Red Velvet', precio: 480 }, { productoId: 4, nombre: 'Chocolate Cupcake', precio: 550 },
  { productoId: 5, nombre: 'Fruit Tarte', precio: 600 },
];
const cli = (id: number, nombre: string, tel: string, calle: string, numero: string, colonia: string, cp: string): ClienteApi => ({
  clienteId: id, nombre, apPaterno: null, apMaterno: null, telefono: tel, direccionId: id * 10, calle, numero, colonia,
  ciudad: 'Oaxaca de Juárez', estadoGeo: 'Oaxaca', cp,
});
export const clientesMock: ClienteApi[] = [
  cli(1, 'María García', '951 123 4567', 'Av. Juárez', '100', 'Centro', '68000'),
  cli(2, 'Juan Pérez', '951 300 4002', 'Calle Reforma', '101 Int. 2', 'Reforma', '68050'),
  cli(3, 'Carlos Ruiz', '951 300 4003', 'Av. Universidad', '220 Int. B', 'Cinco Señores', '68120'),
  cli(4, 'Sofía Hernández', '951 300 4005', 'Calle Murguía', '77', 'La Merced', '68000'),
];

/** "Tabla pedido" en memoria; solo se usa con environment.usarMock = true. Vacía: se llena al conectar el backend. */
export const pedidosMock: PedidoApi[] = [];

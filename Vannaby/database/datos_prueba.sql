--
-- PostgreSQL database dump
--

\restrict obeuIez1e0om4OWj2ceAod7UQ1VMiX1VxU9znhdFVOAxrfFPpm3xbDVvizx9ujd

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: cliente; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.cliente (cliente_id, nombre, ap_paterno, ap_materno, telefono, correo, creado_en) VALUES (1, 'Ana', 'Morales', 'Cruz', '0000000001', 'ana@example.test', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.cliente (cliente_id, nombre, ap_paterno, ap_materno, telefono, correo, creado_en) VALUES (2, 'Luis', 'Ramirez', 'Flores', '0000000002', 'luis@example.test', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.cliente (cliente_id, nombre, ap_paterno, ap_materno, telefono, correo, creado_en) VALUES (3, 'Sofia', 'Mendoza', 'Reyes', '0000000003', 'sofia@example.test', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.cliente (cliente_id, nombre, ap_paterno, ap_materno, telefono, correo, creado_en) VALUES (4, 'Diego', 'Castillo', 'Ortiz', '0000000004', 'diego@example.test', '2026-12-02 01:56:42.248832');


--
-- Data for Name: rol; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.rol (rol_id, nombre_rol, descripcion) VALUES (1, 'Administrador', 'Administracion general del sistema');
INSERT INTO vanabby.rol (rol_id, nombre_rol, descripcion) VALUES (2, 'Vendedor', 'Gestion de clientes y ventas');
INSERT INTO vanabby.rol (rol_id, nombre_rol, descripcion) VALUES (3, 'Almacenista', 'Gestion de inventario y compras');
INSERT INTO vanabby.rol (rol_id, nombre_rol, descripcion) VALUES (4, 'Repartidor', 'Gestion de entregas');


--
-- Data for Name: empleado; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) VALUES (1, 'administrador', '!SIN_CREDENCIAL!', 'Alejandro', 'Garcia', 'Lopez', 1, 0, 0, NULL, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) VALUES (2, 'ventas', '!SIN_CREDENCIAL!', 'Mariana', 'Hernandez', 'Perez', 2, 0, 0, NULL, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) VALUES (3, 'almacen', '!SIN_CREDENCIAL!', 'Carlos', 'Martinez', 'Ruiz', 3, 0, 0, NULL, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) VALUES (4, 'reparto', '!SIN_CREDENCIAL!', 'Miguel', 'Sanchez', 'Diaz', 4, 0, 0, NULL, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) VALUES (5, 'empleado_prueba', '!SIN_CREDENCIAL!', 'Roberto', 'Torres', 'Vargas', 2, 1, 5, NULL, '2026-12-02 01:56:42.248832');


--
-- Data for Name: estado_agenda; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.estado_agenda (estado_agenda_id, nombre_estado) VALUES (1, 'Programada');
INSERT INTO vanabby.estado_agenda (estado_agenda_id, nombre_estado) VALUES (2, 'En proceso');
INSERT INTO vanabby.estado_agenda (estado_agenda_id, nombre_estado) VALUES (3, 'Completada');
INSERT INTO vanabby.estado_agenda (estado_agenda_id, nombre_estado) VALUES (4, 'Cancelada');


--
-- Data for Name: estado_pedido; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (1, 'Pendiente');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (2, 'Confirmado');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (3, 'En preparacion');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (4, 'Listo');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (5, 'Enviado');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (6, 'Entregado');
INSERT INTO vanabby.estado_pedido (estado_pedido_id, nombre_estado) VALUES (7, 'Cancelado');


--
-- Data for Name: estado_venta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.estado_venta (estado_venta_id, nombre_estado) VALUES (1, 'Pendiente');
INSERT INTO vanabby.estado_venta (estado_venta_id, nombre_estado) VALUES (2, 'Pago parcial');
INSERT INTO vanabby.estado_venta (estado_venta_id, nombre_estado) VALUES (3, 'Pagada');
INSERT INTO vanabby.estado_venta (estado_venta_id, nombre_estado) VALUES (4, 'Cancelada');


--
-- Data for Name: metodo_pago; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.metodo_pago (metodo_pago_id, nombre_metodo) VALUES (1, 'Efectivo');
INSERT INTO vanabby.metodo_pago (metodo_pago_id, nombre_metodo) VALUES (2, 'Tarjeta');
INSERT INTO vanabby.metodo_pago (metodo_pago_id, nombre_metodo) VALUES (3, 'Transferencia bancaria');


--
-- Data for Name: prioridad; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.prioridad (prioridad_id, nombre_prioridad) VALUES (1, 'Baja');
INSERT INTO vanabby.prioridad (prioridad_id, nombre_prioridad) VALUES (2, 'Normal');
INSERT INTO vanabby.prioridad (prioridad_id, nombre_prioridad) VALUES (3, 'Alta');
INSERT INTO vanabby.prioridad (prioridad_id, nombre_prioridad) VALUES (4, 'Urgente');


--
-- Data for Name: pedido; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.pedido (pedido_id, cliente_id, empleado_id, estado_pedido_id, prioridad_id, fecha_pedido, fecha_entrega_programada) VALUES (1, 1, 2, 3, 3, '2026-12-02 01:56:42.248832', '2026-12-04 01:56:42.248832');
INSERT INTO vanabby.pedido (pedido_id, cliente_id, empleado_id, estado_pedido_id, prioridad_id, fecha_pedido, fecha_entrega_programada) VALUES (2, 2, 2, 6, 2, '2026-12-01 01:56:42.248832', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.pedido (pedido_id, cliente_id, empleado_id, estado_pedido_id, prioridad_id, fecha_pedido, fecha_entrega_programada) VALUES (3, 3, 2, 1, 4, '2026-12-02 01:56:42.248832', '2026-12-03 01:56:42.248832');


--
-- Data for Name: venta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.venta (venta_id, empleado_id, cliente_id, metodo_pago_id, estado_venta_id, pedido_id, fecha_venta, fecha_entrega_programada, total) VALUES (1, 2, 1, 3, 2, 1, '2026-12-02 01:56:42.248832', '2026-12-04 01:56:42.248832', 450.00);
INSERT INTO vanabby.venta (venta_id, empleado_id, cliente_id, metodo_pago_id, estado_venta_id, pedido_id, fecha_venta, fecha_entrega_programada, total) VALUES (2, 2, 2, 1, 3, 2, '2026-12-01 01:56:42.248832', '2026-12-02 01:56:42.248832', 360.00);


--
-- Data for Name: agenda; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.agenda (agenda_id, venta_id, fecha_programada, responsable_empleado_id, estado_agenda_id, notas) VALUES (1, 1, '2026-12-03 01:56:42.248832', 1, 1, 'Preparacion del pastel de chocolate');
INSERT INTO vanabby.agenda (agenda_id, venta_id, fecha_programada, responsable_empleado_id, estado_agenda_id, notas) VALUES (2, 2, '2026-12-01 01:56:42.248832', 2, 3, 'Pedido de cupcakes completado');


--
-- Data for Name: estado_anticipo; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.estado_anticipo (estado_anticipo_id, nombre_estado) VALUES (1, 'Registrado');
INSERT INTO vanabby.estado_anticipo (estado_anticipo_id, nombre_estado) VALUES (2, 'Liquidado');
INSERT INTO vanabby.estado_anticipo (estado_anticipo_id, nombre_estado) VALUES (3, 'Cancelado');


--
-- Data for Name: anticipo; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.anticipo (anticipo_id, venta_id, cliente_id, monto_anticipo, monto_restante, fecha_registro, fecha_limite, estado_anticipo_id, metodo_pago_id) VALUES (1, 1, 1, 200.00, 250.00, '2026-12-02 01:56:42.248832', '2026-12-04 01:56:42.248832', 1, 3);


--
-- Data for Name: bloqueo; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.bloqueo (bloqueo_id, empleado_id, cliente_id, fecha_bloqueo, intentos_acumulados, desbloqueado_por_empleado_id, fecha_desbloqueo, motivo) VALUES (1, 5, NULL, '2026-12-02 01:56:42.248832', 5, NULL, NULL, 'Intentos fallidos de prueba');


--
-- Data for Name: categoria; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.categoria (categoria_id, nombre_categoria) VALUES (1, 'Pasteles');
INSERT INTO vanabby.categoria (categoria_id, nombre_categoria) VALUES (2, 'Cupcakes');
INSERT INTO vanabby.categoria (categoria_id, nombre_categoria) VALUES (3, 'Galletas');
INSERT INTO vanabby.categoria (categoria_id, nombre_categoria) VALUES (4, 'Postres');


--
-- Data for Name: estado_compra; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.estado_compra (estado_compra_id, nombre_estado) VALUES (1, 'Pendiente');
INSERT INTO vanabby.estado_compra (estado_compra_id, nombre_estado) VALUES (2, 'En transito');
INSERT INTO vanabby.estado_compra (estado_compra_id, nombre_estado) VALUES (3, 'Recibida');
INSERT INTO vanabby.estado_compra (estado_compra_id, nombre_estado) VALUES (4, 'Cancelada');


--
-- Data for Name: proveedor; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.proveedor (proveedor_id, nombre, contacto_nombre, contacto_ap_paterno, contacto_ap_materno, telefono, correo, notas) VALUES (1, 'Distribuidora de Insumos de Prueba', 'Jorge', 'Salinas', 'Cruz', '0000000005', 'insumos@example.test', 'Proveedor ficticio de materias primas');
INSERT INTO vanabby.proveedor (proveedor_id, nombre, contacto_nombre, contacto_ap_paterno, contacto_ap_materno, telefono, correo, notas) VALUES (2, 'Lacteos de Prueba', 'Laura', 'Jimenez', 'Ruiz', '0000000006', 'lacteos@example.test', 'Proveedor ficticio de productos lacteos');


--
-- Data for Name: compra; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.compra (compra_id, proveedor_id, creado_en, fecha_esperada, estado_compra_id) VALUES (1, 1, '2026-12-02 01:56:42.248832', '2026-12-02', 3);
INSERT INTO vanabby.compra (compra_id, proveedor_id, creado_en, fecha_esperada, estado_compra_id) VALUES (2, 2, '2026-12-02 01:56:42.248832', '2026-12-04', 1);


--
-- Data for Name: unidad_medida; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) VALUES (1, 'kg', 'Kilogramo');
INSERT INTO vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) VALUES (2, 'g', 'Gramo');
INSERT INTO vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) VALUES (3, 'L', 'Litro');
INSERT INTO vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) VALUES (4, 'ml', 'Mililitro');
INSERT INTO vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) VALUES (5, 'pza', 'Pieza');


--
-- Data for Name: ingrediente; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (1, 'Harina de trigo', 1, 25.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (2, 'Azucar', 1, 30.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (3, 'Chocolate', 1, 180.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (4, 'Leche', 3, 28.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (5, 'Huevo', 5, 4.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (6, 'Mantequilla', 1, 160.000000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (7, 'Vainilla', 4, 0.800000);
INSERT INTO vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) VALUES (8, 'Fresa', 1, 95.000000);


--
-- Data for Name: detalle_compra; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (1, 1, 1, 20.0000, 25.000000, 500.00);
INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (2, 1, 2, 15.0000, 30.000000, 450.00);
INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (3, 1, 3, 5.0000, 180.000000, 900.00);
INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (4, 1, 5, 60.0000, 4.000000, 240.00);
INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (5, 2, 4, 10.0000, 28.000000, 280.00);
INSERT INTO vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES (6, 2, 6, 5.0000, 160.000000, 800.00);


--
-- Data for Name: producto; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.producto (producto_id, sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en) VALUES (1, 'PAS-001', 'Pastel de chocolate', 'Pastel artesanal de chocolate', NULL, 1, 450.00, 90, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.producto (producto_id, sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en) VALUES (2, 'CUP-001', 'Caja de cupcakes', 'Caja de seis cupcakes de vainilla', NULL, 2, 180.00, 45, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.producto (producto_id, sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en) VALUES (3, 'GAL-001', 'Galletas de mantequilla', 'Caja de doce galletas', NULL, 3, 120.00, 40, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.producto (producto_id, sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en) VALUES (4, 'POS-001', 'Pastel de fresa', 'Pastel con fresas y crema', NULL, 1, 480.00, 90, '2026-12-02 01:56:42.248832');


--
-- Data for Name: detalle_venta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.detalle_venta (detalle_venta_id, venta_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (1, 1, 1, 1, 450.00, 450.00);
INSERT INTO vanabby.detalle_venta (detalle_venta_id, venta_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (2, 2, 2, 2, 180.00, 360.00);


--
-- Data for Name: direccion_cliente; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.direccion_cliente (direccion_id, cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (1, 1, 'Casa', 'Calle de Prueba', '301', 'Centro', 'Oaxaca de Juarez', 'Oaxaca', '68000', 1);
INSERT INTO vanabby.direccion_cliente (direccion_id, cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (2, 2, 'Trabajo', 'Avenida de Prueba', '302', 'Reforma', 'Oaxaca de Juarez', 'Oaxaca', '68050', 1);
INSERT INTO vanabby.direccion_cliente (direccion_id, cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (3, 3, 'Casa', 'Calle de Prueba', '303', 'Centro', 'Oaxaca de Juarez', 'Oaxaca', '68000', 1);
INSERT INTO vanabby.direccion_cliente (direccion_id, cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (4, 4, 'Casa', 'Calle de Prueba', '304', 'Reforma', 'Oaxaca de Juarez', 'Oaxaca', '68050', 1);


--
-- Data for Name: direccion_empleado; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.direccion_empleado (direccion_id, empleado_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (1, 1, 'Casa', 'Calle de Prueba', '101', 'Centro', 'Oaxaca de Juarez', 'Oaxaca', '68000', 1);
INSERT INTO vanabby.direccion_empleado (direccion_id, empleado_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (2, 2, 'Casa', 'Avenida de Prueba', '202', 'Reforma', 'Oaxaca de Juarez', 'Oaxaca', '68050', 1);


--
-- Data for Name: direccion_proveedor; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.direccion_proveedor (direccion_id, proveedor_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (1, 1, 'Sucursal', 'Calle de Prueba', '401', 'Centro', 'Oaxaca de Juarez', 'Oaxaca', '68000', 1);
INSERT INTO vanabby.direccion_proveedor (direccion_id, proveedor_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES (2, 2, 'Sucursal', 'Calle de Prueba', '402', 'Reforma', 'Oaxaca de Juarez', 'Oaxaca', '68050', 1);


--
-- Data for Name: envio; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.envio (envio_id, pedido_id, direccion_id, empleado_id, costo_envio, fecha_salida, fecha_entrega_real, notas) VALUES (1, 1, 1, 4, 50.00, NULL, NULL, 'Entrega pendiente');
INSERT INTO vanabby.envio (envio_id, pedido_id, direccion_id, empleado_id, costo_envio, fecha_salida, fecha_entrega_real, notas) VALUES (2, 2, 2, 4, 0.00, '2026-12-01 23:56:42.248832', '2026-12-02 00:56:42.248832', 'Entrega realizada correctamente');


--
-- Data for Name: inventario_producto; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.inventario_producto (inv_producto_id, producto_id, stock_disponible, stock_minimo, actualizado_en) VALUES (1, 1, 5, 2, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.inventario_producto (inv_producto_id, producto_id, stock_disponible, stock_minimo, actualizado_en) VALUES (2, 2, 12, 4, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.inventario_producto (inv_producto_id, producto_id, stock_disponible, stock_minimo, actualizado_en) VALUES (3, 3, 20, 5, '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.inventario_producto (inv_producto_id, producto_id, stock_disponible, stock_minimo, actualizado_en) VALUES (4, 4, 3, 2, '2026-12-02 01:56:42.248832');


--
-- Data for Name: lote_inventario; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.lote_inventario (lote_id, ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en) VALUES (1, 1, 'HAR-001', 20.0000, 1, '2027-05-31', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.lote_inventario (lote_id, ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en) VALUES (2, 2, 'AZU-001', 15.0000, 1, '2027-12-02', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.lote_inventario (lote_id, ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en) VALUES (3, 3, 'CHO-001', 5.0000, 1, '2027-04-01', '2026-12-02 01:56:42.248832');
INSERT INTO vanabby.lote_inventario (lote_id, ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en) VALUES (4, 5, 'HUE-001', 60.0000, 5, '2026-12-17', '2026-12-02 01:56:42.248832');


--
-- Data for Name: pago_venta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.pago_venta (pago_venta_id, venta_id, metodo_pago_id, monto, pagado_en, registrado_por) VALUES (1, 2, 1, 360.00, '2026-12-02 01:56:42.248832', 2);


--
-- Data for Name: receta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.receta (receta_id, producto_id, rendimiento, tiempo_estimado_min) VALUES (1, 1, 1, 90);
INSERT INTO vanabby.receta (receta_id, producto_id, rendimiento, tiempo_estimado_min) VALUES (2, 2, 6, 45);
INSERT INTO vanabby.receta (receta_id, producto_id, rendimiento, tiempo_estimado_min) VALUES (3, 3, 12, 40);
INSERT INTO vanabby.receta (receta_id, producto_id, rendimiento, tiempo_estimado_min) VALUES (4, 4, 1, 90);


--
-- Data for Name: paso_receta; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (1, 1, 1, 'Mezclar los ingredientes secos');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (2, 1, 2, 'Incorporar huevo, leche y mantequilla');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (3, 1, 3, 'Hornear la mezcla');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (4, 1, 4, 'Decorar con chocolate');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (5, 2, 1, 'Preparar la mezcla de vainilla');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (6, 2, 2, 'Distribuir en moldes');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (7, 2, 3, 'Hornear y decorar');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (8, 3, 1, 'Preparar la masa');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (9, 3, 2, 'Formar las galletas');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (10, 3, 3, 'Hornear');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (11, 4, 1, 'Preparar el bizcocho');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (12, 4, 2, 'Hornear y dejar enfriar');
INSERT INTO vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) VALUES (13, 4, 3, 'Decorar con fresas');


--
-- Data for Name: permiso; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (1, 'gestionar_clientes', 'Administrar clientes');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (2, 'gestionar_productos', 'Administrar productos');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (3, 'gestionar_pedidos', 'Administrar pedidos');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (4, 'gestionar_pagos', 'Registrar pagos');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (5, 'gestionar_almacen', 'Administrar inventario');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (6, 'gestionar_compras', 'Administrar compras');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (7, 'gestionar_envios', 'Administrar entregas');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (8, 'gestionar_monitoreo', 'Consultar operaciones');
INSERT INTO vanabby.permiso (permiso_id, nombre_permiso, descripcion) VALUES (9, 'gestionar_empleados', 'Administrar empleados');


--
-- Data for Name: receta_ingrediente; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 1, 0.5000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 2, 0.2500);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 3, 0.3000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 4, 0.2500);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 5, 4.0000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (1, 6, 0.2000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (2, 1, 0.2500);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (2, 2, 0.1500);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (2, 5, 2.0000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (2, 6, 0.1000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (2, 7, 10.0000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (3, 1, 0.3000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (3, 2, 0.1000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (3, 6, 0.2000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (4, 1, 0.5000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (4, 2, 0.2500);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (4, 5, 4.0000);
INSERT INTO vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) VALUES (4, 8, 0.5000);


--
-- Data for Name: rol_permiso; Type: TABLE DATA; Schema: vanabby; Owner: postgres
--

INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 1);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 2);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 3);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 4);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 5);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 6);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 7);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 8);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (1, 9);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (2, 1);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (2, 3);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (2, 4);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (3, 5);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (3, 6);
INSERT INTO vanabby.rol_permiso (rol_id, permiso_id) VALUES (4, 7);


--
-- PostgreSQL database dump complete
--

\unrestrict obeuIez1e0om4OWj2ceAod7UQ1VMiX1VxU9znhdFVOAxrfFPpm3xbDVvizx9ujd


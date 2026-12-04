-- Restauración en SQL plano de vanabbybd.sql (dump PostgreSQL 17.5). Crea el esquema vanabby con sus datos.
SET client_encoding='UTF8';
SET standard_conforming_strings=on;

SET client_encoding = 'UTF8';

SET standard_conforming_strings = 'on';

CREATE SCHEMA vanabby;

CREATE TABLE vanabby.agenda (
    agenda_id integer NOT NULL,
    venta_id integer,
    fecha_programada timestamp without time zone,
    responsable_empleado_id integer,
    estado_agenda_id integer,
    notas text
);

CREATE TABLE vanabby.anticipo (
    anticipo_id integer NOT NULL,
    venta_id integer,
    cliente_id integer,
    monto_anticipo numeric(12,2) NOT NULL,
    monto_restante numeric(12,2) NOT NULL,
    fecha_registro timestamp without time zone NOT NULL,
    fecha_limite timestamp without time zone,
    estado_anticipo_id integer,
    metodo_pago_id integer
);

CREATE TABLE vanabby.bloqueo (
    bloqueo_id integer NOT NULL,
    empleado_id integer,
    cliente_id integer,
    fecha_bloqueo timestamp without time zone,
    intentos_acumulados integer NOT NULL,
    desbloqueado_por_empleado_id integer,
    fecha_desbloqueo timestamp without time zone,
    motivo text
);

CREATE TABLE vanabby.categoria (
    categoria_id integer NOT NULL,
    nombre_categoria character varying(80) NOT NULL
);

CREATE TABLE vanabby.cliente (
    cliente_id integer NOT NULL,
    nombre character varying(80) NOT NULL,
    ap_paterno character varying(60),
    ap_materno character varying(60),
    telefono character varying(20),
    correo character varying(120),
    creado_en timestamp without time zone
);

CREATE TABLE vanabby.compra (
    compra_id integer NOT NULL,
    proveedor_id integer,
    creado_en timestamp without time zone,
    fecha_esperada date,
    estado_compra_id integer
);

CREATE TABLE vanabby.detalle_compra (
    detalle_compra_id integer NOT NULL,
    compra_id integer,
    ingrediente_id integer,
    cantidad numeric(12,4) NOT NULL,
    precio_unitario numeric(12,6) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);

CREATE TABLE vanabby.detalle_venta (
    detalle_venta_id integer NOT NULL,
    venta_id integer,
    producto_id integer,
    cantidad integer NOT NULL,
    precio_unitario numeric(10,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);

CREATE TABLE vanabby.direccion_cliente (
    direccion_id integer NOT NULL,
    cliente_id integer NOT NULL,
    alias character varying(40),
    calle character varying(150),
    numero character varying(20),
    colonia character varying(100),
    ciudad character varying(80),
    estado_geo character varying(80),
    cp character varying(10),
    es_principal smallint
);

CREATE TABLE vanabby.direccion_empleado (
    direccion_id integer NOT NULL,
    empleado_id integer NOT NULL,
    alias character varying(40),
    calle character varying(150),
    numero character varying(20),
    colonia character varying(100),
    ciudad character varying(80),
    estado_geo character varying(80),
    cp character varying(10),
    es_principal smallint
);

CREATE TABLE vanabby.direccion_proveedor (
    direccion_id integer NOT NULL,
    proveedor_id integer NOT NULL,
    alias character varying(40),
    calle character varying(150),
    numero character varying(20),
    colonia character varying(100),
    ciudad character varying(80),
    estado_geo character varying(80),
    cp character varying(10),
    es_principal smallint
);

CREATE TABLE vanabby.empleado (
    empleado_id integer NOT NULL,
    nombre_usuario character varying(80) NOT NULL,
    clave_hash character varying(255) NOT NULL,
    nombre character varying(80),
    ap_paterno character varying(60),
    ap_materno character varying(60),
    rol_id integer,
    bloqueado smallint,
    intentos_fallidos integer,
    ultimo_intento timestamp without time zone,
    creado_en timestamp without time zone
);

CREATE TABLE vanabby.envio (
    envio_id integer NOT NULL,
    pedido_id integer NOT NULL,
    direccion_id integer NOT NULL,
    empleado_id integer,
    costo_envio numeric(12,2),
    fecha_salida timestamp without time zone,
    fecha_entrega_real timestamp without time zone,
    notas text
);

CREATE TABLE vanabby.estado_agenda (
    estado_agenda_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);

CREATE TABLE vanabby.estado_anticipo (
    estado_anticipo_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);

CREATE TABLE vanabby.estado_compra (
    estado_compra_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);

CREATE TABLE vanabby.estado_pedido (
    estado_pedido_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);

CREATE TABLE vanabby.estado_venta (
    estado_venta_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);

CREATE TABLE vanabby.ingrediente (
    ingrediente_id integer NOT NULL,
    nombre character varying(150) NOT NULL,
    unidad_medida_id integer NOT NULL,
    costo_por_unidad numeric(12,6)
);

CREATE TABLE vanabby.inventario_producto (
    inv_producto_id integer NOT NULL,
    producto_id integer NOT NULL,
    stock_disponible integer NOT NULL,
    stock_minimo integer NOT NULL,
    actualizado_en timestamp without time zone
);

CREATE TABLE vanabby.lote_inventario (
    lote_id integer NOT NULL,
    ingrediente_id integer,
    numero_lote character varying(50),
    cantidad numeric(12,4),
    unidad_medida_id integer,
    fecha_caducidad date,
    creado_en timestamp without time zone
);

CREATE TABLE vanabby.metodo_pago (
    metodo_pago_id integer NOT NULL,
    nombre_metodo character varying(50) NOT NULL
);

CREATE TABLE vanabby.pago_venta (
    pago_venta_id integer NOT NULL,
    venta_id integer,
    metodo_pago_id integer,
    monto numeric(12,2) NOT NULL,
    pagado_en timestamp without time zone,
    registrado_por integer
);

CREATE TABLE vanabby.paso_receta (
    paso_id integer NOT NULL,
    receta_id integer,
    numero_paso integer,
    descripcion character varying(255)
);

CREATE TABLE vanabby.pedido (
    pedido_id integer NOT NULL,
    cliente_id integer NOT NULL,
    empleado_id integer NOT NULL,
    estado_pedido_id integer NOT NULL,
    prioridad_id integer NOT NULL,
    fecha_pedido timestamp without time zone NOT NULL,
    fecha_entrega_programada timestamp without time zone
);

CREATE TABLE vanabby.permiso (
    permiso_id integer NOT NULL,
    nombre_permiso character varying(100) NOT NULL,
    descripcion text
);

CREATE TABLE vanabby.prioridad (
    prioridad_id integer NOT NULL,
    nombre_prioridad character varying(50) NOT NULL
);

CREATE TABLE vanabby.producto (
    producto_id integer NOT NULL,
    sku character varying(30) NOT NULL,
    nombre character varying(150) NOT NULL,
    descripcion text,
    imagen character varying(255),
    categoria_id integer,
    precio numeric(10,2) NOT NULL,
    tiempo_preparacion_min integer,
    creado_en timestamp without time zone
);

CREATE TABLE vanabby.proveedor (
    proveedor_id integer NOT NULL,
    nombre character varying(150) NOT NULL,
    contacto_nombre character varying(80),
    contacto_ap_paterno character varying(60),
    contacto_ap_materno character varying(60),
    telefono character varying(40),
    correo character varying(120),
    notas text
);

CREATE TABLE vanabby.receta (
    receta_id integer NOT NULL,
    producto_id integer,
    rendimiento integer,
    tiempo_estimado_min integer
);

CREATE TABLE vanabby.receta_ingrediente (
    receta_id integer NOT NULL,
    ingrediente_id integer NOT NULL,
    cantidad numeric(12,4)
);

CREATE TABLE vanabby.rol (
    rol_id integer NOT NULL,
    nombre_rol character varying(50) NOT NULL,
    descripcion text
);

CREATE TABLE vanabby.rol_permiso (
    rol_id integer NOT NULL,
    permiso_id integer NOT NULL
);

CREATE TABLE vanabby.unidad_medida (
    unidad_medida_id integer NOT NULL,
    simbolo character varying(10) NOT NULL,
    descripcion character varying(60)
);

CREATE TABLE vanabby.venta (
    venta_id integer NOT NULL,
    empleado_id integer,
    cliente_id integer,
    metodo_pago_id integer,
    estado_venta_id integer,
    pedido_id integer,
    fecha_venta timestamp without time zone NOT NULL,
    fecha_entrega_programada timestamp without time zone,
    total numeric(12,2) NOT NULL
);

COPY vanabby.agenda (agenda_id, venta_id, fecha_programada, responsable_empleado_id, estado_agenda_id, notas) FROM stdin;
1	1	2025-01-20 22:00:00	3	1	Pedido para evento
2	2	2025-01-23 03:00:00	3	1	Entrega a domicilio
3	3	2025-01-23 21:00:00	9	1	Recoger en tienda
4	4	2025-01-26 06:00:00	3	1	Evento corporativo
5	5	2025-01-27 00:00:00	9	1	Cumpleaños
\.



COPY vanabby.anticipo (anticipo_id, venta_id, cliente_id, monto_anticipo, monto_restante, fecha_registro, fecha_limite, estado_anticipo_id, metodo_pago_id) FROM stdin;
1	1	1	300.00	0.00	2025-11-21 20:49:59	2025-01-20 12:00:00	\N	1
2	2	2	500.00	700.00	2025-11-21 20:49:59	2025-01-22 12:00:00	1	1
3	3	3	200.00	250.00	2025-11-21 20:49:59	2025-01-23 12:00:00	1	1
4	4	1	400.00	580.00	2025-11-21 20:49:59	2025-01-25 12:00:00	1	1
5	5	2	100.00	550.00	2025-11-21 20:49:59	2025-01-26 12:00:00	1	1
6	6	3	600.00	700.00	2025-11-21 20:49:59	2025-01-27 12:00:00	1	1
8	20	8	1950.00	0.00	2026-06-02 20:28:20	2026-06-15 06:00:00	\N	\N
9	23	9	504.00	1176.00	2026-06-02 22:52:23	2026-06-03 06:00:00	1	\N
\.



COPY vanabby.bloqueo (bloqueo_id, empleado_id, cliente_id, fecha_bloqueo, intentos_acumulados, desbloqueado_por_empleado_id, fecha_desbloqueo, motivo) FROM stdin;
1	3	\N	2025-01-05 20:30:00	3	\N	\N	Intentos fallidos de acceso
2	4	\N	2025-01-06 21:10:00	3	\N	\N	Intentos fallidos de acceso
\.



COPY vanabby.categoria (categoria_id, nombre_categoria) FROM stdin;
3	Cupcakes
5	Galletas
7	Panadería
1	Pasteles
4	Postres
6	Tartas
2	Tortas
\.



COPY vanabby.cliente (cliente_id, nombre, ap_paterno, ap_materno, telefono, correo, creado_en) FROM stdin;
1	María	López	Ruiz	5510102020	maria@example.com	2025-11-21 20:49:59
2	Juan	Pérez	Garcia	5520203030	juan@example.com	2025-11-21 20:49:59
3	Ana	Torres	Martinez	5530304040	ana@example.com	2025-11-21 20:49:59
4	Carlos	Ruiz	Hernandez	5540405050	carlos@example.com	2025-11-21 20:49:59
5	Laura	García	Fernandez	5550506060	laura@example.com	2025-11-21 20:49:59
6	Marco	Jimenez	Juarez	9514147400	ssjdarkdeath20@gmail.com	2026-05-21 00:36:27
8	Jaime	Martinez	Ochoa	9513097729	jaimemrtz29@gmail.com	2026-05-22 13:50:14
9	Sebastian	Perez	Sanchez	9512368974	23161125@itoaxaca.edu.mx	2026-06-02 22:47:50
10	Eliseo	Pacheco	Cortes	9516071063	eliseodecancer@gmail.com	2026-09-08 14:58:20
\.



COPY vanabby.compra (compra_id, proveedor_id, creado_en, fecha_esperada, estado_compra_id) FROM stdin;
1	1	2025-11-21 20:49:59	2025-02-01	1
2	2	2025-11-21 20:49:59	2025-02-03	1
3	1	2025-11-21 20:49:59	2025-02-05	1
4	2	2025-11-21 20:49:59	2025-02-06	1
5	1	2025-11-21 20:49:59	2025-02-07	2
6	2	2025-11-21 20:49:59	2025-02-08	1
7	1	2025-11-21 20:49:59	2025-02-10	1
8	2	2025-11-21 20:49:59	2025-02-12	1
9	1	2025-11-21 20:49:59	2025-02-14	2
10	2	2025-11-21 20:49:59	2025-02-15	1
\.



COPY vanabby.detalle_compra (detalle_compra_id, compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) FROM stdin;
1	1	1	5000.0000	0.001800	5000.00
2	1	2	2000.0000	0.000900	4000.00
3	2	3	1000.0000	0.007500	3000.00
4	2	4	200.0000	1.400000	800.00
5	3	5	3000.0000	0.002000	15000.00
6	3	6	500.0000	0.012000	3000.00
7	4	8	800.0000	0.009000	6400.00
8	5	9	1200.0000	0.009500	10800.00
9	5	10	1500.0000	0.002500	15000.00
10	6	11	600.0000	0.035000	6600.00
11	6	12	1500.0000	0.004000	18000.00
12	7	13	200.0000	0.110000	2600.00
13	7	14	2500.0000	0.018000	35000.00
14	8	15	700.0000	0.004000	10500.00
15	8	16	500.0000	0.018000	8000.00
16	9	17	1200.0000	0.009000	20400.00
17	9	18	3000.0000	0.002500	54000.00
18	10	19	800.0000	0.025000	15200.00
19	10	20	100.0000	0.018000	2000.00
\.



COPY vanabby.detalle_venta (detalle_venta_id, venta_id, producto_id, cantidad, precio_unitario, subtotal) FROM stdin;
1	1	1	1	650.00	650.00
2	1	3	2	100.00	200.00
3	2	1	1	650.00	650.00
4	2	8	1	550.00	550.00
5	3	4	3	150.00	450.00
6	4	2	2	450.00	900.00
7	4	6	1	80.00	80.00
8	5	5	1	650.00	650.00
9	6	1	1	650.00	650.00
10	6	3	3	120.00	360.00
11	6	7	1	290.00	290.00
12	7	4	2	150.00	300.00
13	8	9	1	700.00	700.00
14	8	3	2	120.00	240.00
15	8	6	2	80.00	160.00
16	9	10	2	140.00	280.00
17	9	5	1	500.00	500.00
18	10	2	1	450.00	450.00
19	10	8	1	550.00	550.00
20	2	3	5	120.00	600.00
21	19	4	1	50.00	50.00
22	20	1	10	650.00	6500.00
23	21	11	5	255.00	1275.00
24	22	6	2	520.00	1040.00
25	23	8	7	240.00	1680.00
26	24	4	6	50.00	300.00
27	25	3	15	120.00	1800.00
28	26	4	3	50.00	150.00
29	27	4	3	50.00	150.00
\.



COPY vanabby.direccion_cliente (direccion_id, cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) FROM stdin;
1	1	Principal	Calle Falsa	123	Colonia Narvarte	Ciudad de México	CDMX	03020	1
2	2	Principal	Av. Reforma	200	Juárez	Ciudad de México	CDMX	06600	1
3	3	Principal	Col. Centro	55	Centro Histórico	Ciudad de México	CDMX	06010	1
4	4	Principal	Av. Universidad	77	Copilco	Ciudad de México	CDMX	04360	1
5	5	Principal	Calle Hidalgo	99	Santa María la Ribera	Ciudad de México	CDMX	06400	1
6	6	Principal	Antonio de León	705	Centro	Oaxaca de Juárez	Oaxaca	68000	1
7	8	Principal	La Luz #33	15	San Felipe del Agua	Oaxaca de Juárez	Oaxaca	68020	1
8	9	Principal	Manzana L #23	\N	Solidaridad	Solidaridad	Oaxaca	68018	1
9	10	Principal	sabinos #85	\N	La Cienega	La Cienega	Oaxaca	71260	1
\.



COPY vanabby.direccion_empleado (direccion_id, empleado_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) FROM stdin;
1	3	Casa	Calle Morelos	14	Centro	Oaxaca de Juárez	Oaxaca	68000	1
2	4	Casa	Av. Juárez	88	Reforma	Oaxaca de Juárez	Oaxaca	68050	1
3	7	Casa	Calle Independencia	5	Ex Marquesado	Oaxaca de Juárez	Oaxaca	68020	1
4	1	Casa	Calle Constitución	12	Centro Histórico	Oaxaca de Juárez	Oaxaca	68000	1
5	2	Casa	Av. Ferrocarril	33	Sta. Rosa Panzacola	Oaxaca de Juárez	Oaxaca	68040	1
6	5	Casa	Calz. Madero	55	Trinidad de las Huertas	Oaxaca de Juárez	Oaxaca	68030	1
7	6	Casa	Calle Tinoco y Palacios	8	Centro	Oaxaca de Juárez	Oaxaca	68000	1
8	8	Casa	Blvd. Eduardo Vasconcelos	100	Estrella	Oaxaca de Juárez	Oaxaca	68070	1
9	9	Casa	Calle Pino Suárez	22	Volcanes	Oaxaca de Juárez	Oaxaca	68060	1
10	10	Casa	Periférico	300	Montoya	Oaxaca de Juárez	Oaxaca	68080	1
\.



COPY vanabby.direccion_proveedor (direccion_id, proveedor_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) FROM stdin;
1	1	Bodega principal	Blvd. Industrial	200	Industrial Vallejo	Ciudad de México	CDMX	02300	1
2	2	Planta	Av. Lácteos	45	El Álamo	Guadalajara	Jalisco	44490	1
\.



COPY vanabby.empleado (empleado_id, nombre_usuario, clave_hash, nombre, ap_paterno, ap_materno, rol_id, bloqueado, intentos_fallidos, ultimo_intento, creado_en) FROM stdin;
1	admin	$2a$10$adminhash	Carlos	Mendoza	Ríos	1	0	0	2026-05-18 23:01:05	2025-11-21 20:49:59
2	gerente1	$2a$10$gerentehash	Ana	Sánchez	Vidal	2	0	0	\N	2025-11-21 20:49:59
3	repostero1	$2a$10$reposthash	Luis	Ramírez	Cruz	3	0	0	\N	2025-11-21 20:49:59
4	cajero1	$2a$10$cajerohash	Marta	Flores	Gutiérrez	4	0	0	2026-05-27 23:46:16	2025-11-21 20:49:59
5	super1	$2a$10$suphash	Juan	Herrera	Morales	5	0	0	\N	2025-11-21 20:49:59
6	marketing1	$2a$10$markhash	Rosa	Peña	Jiménez	6	0	0	\N	2025-11-21 20:49:59
7	repartidor1	$2a$10$rephash	Pedro	Castro	López	7	0	0	\N	2025-11-21 20:49:59
8	empleado8	$2a$10$empleado8	Sofía	Martínez	Ortega	4	0	0	\N	2025-11-21 20:49:59
9	empleado9	$2a$10$empleado9	Diego	Torres	Vargas	3	0	0	\N	2025-11-21 20:49:59
10	empleado10	UtCR7tr#	Valeria	Gómez	Reyes	2	0	0	\N	2025-11-21 20:49:59
11	Eliseo1	hola123	Eliseo	Pacheco	Cortes	3	0	0	\N	2026-06-02 20:33:56
\.



COPY vanabby.envio (envio_id, pedido_id, direccion_id, empleado_id, costo_envio, fecha_salida, fecha_entrega_real, notas) FROM stdin;
\.



COPY vanabby.estado_agenda (estado_agenda_id, nombre_estado) FROM stdin;
3	CANCELADO
2	COMPLETADO
1	PROGRAMADO
4	REPROGRAMADO
\.



COPY vanabby.estado_anticipo (estado_anticipo_id, nombre_estado) FROM stdin;
3	CANCELADO
2	LIQUIDADO
4	PARCIAL
1	PENDIENTE
\.



COPY vanabby.estado_compra (estado_compra_id, nombre_estado) FROM stdin;
1	ABIERTO
3	CANCELADO
4	PARCIAL
2	RECIBIDO
\.



COPY vanabby.estado_pedido (estado_pedido_id, nombre_estado) FROM stdin;
\.



COPY vanabby.estado_venta (estado_venta_id, nombre_estado) FROM stdin;
3	CANCELADO
4	EN_PREPARACION
5	ENTREGADO
2	PAGADO
1	PENDIENTE
\.



COPY vanabby.ingrediente (ingrediente_id, nombre, unidad_medida_id, costo_por_unidad) FROM stdin;
1	Harina	1	0.002000
2	Azúcar	1	0.001000
3	Mantequilla	1	0.008000
4	Huevos	5	1.500000
5	Leche	3	0.003000
6	Cocoa	1	0.010000
7	Vainilla	3	0.120000
8	Chocolate	1	0.020000
9	Queso Crema	1	0.010000
10	Galleta Molida	1	0.003000
11	Fresas	1	0.030000
12	Limón (jugo)	3	0.005000
13	Aceite Vegetal	3	0.004000
14	Avena	1	0.002000
15	Azúcar Glass	1	0.002000
16	Colorante Rojo	1	0.020000
17	Crema Batida	3	0.010000
18	Miel	1	0.006000
19	Nuez Picada	1	0.040000
20	Frutas Mixtas	1	0.030000
\.



COPY vanabby.inventario_producto (inv_producto_id, producto_id, stock_disponible, stock_minimo, actualizado_en) FROM stdin;
1	1	1	2	2026-06-02 20:38:39
2	2	25	5	2026-05-24 01:46:05
3	3	0	5	2026-09-08 14:52:04
4	4	18	10	2026-09-08 14:59:27
5	5	20	5	2026-05-24 01:46:05
6	6	6	2	2026-06-02 22:42:33
7	7	12	2	2026-05-24 01:46:05
8	8	43	10	2026-06-02 22:51:27
9	9	18	5	2026-05-24 01:46:05
10	10	22	5	2026-05-24 01:46:05
11	11	2	0	2026-06-02 20:40:00
\.



COPY vanabby.lote_inventario (lote_id, ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en) FROM stdin;
1	1	L-HAR-001	4600.0000	1	2026-06-01	2025-11-21 20:49:59
2	1	L-HAR-002	3000.0000	1	2026-08-01	2025-11-21 20:49:59
3	2	L-AZU-001	9800.0000	1	2027-01-01	2025-11-21 20:49:59
4	3	L-MAN-001	1750.0000	1	2025-12-01	2025-11-21 20:49:59
5	4	L-HUE-001	200.0000	5	2025-11-30	2025-11-21 20:49:59
6	5	L-LEC-001	5000.0000	3	2025-09-15	2025-11-21 20:49:59
7	6	L-COC-001	920.0000	1	2026-02-01	2025-11-21 20:49:59
8	7	L-VAN-001	500.0000	3	2027-01-01	2025-11-21 20:49:59
9	8	L-CHO-001	2800.0000	1	2026-11-01	2025-11-21 20:49:59
10	9	L-QC-001	1500.0000	1	2025-12-30	2025-11-21 20:49:59
11	10	L-GAL-001	2000.0000	1	2026-03-01	2025-11-21 20:49:59
12	11	L-FRU-001	2500.0000	1	2025-11-25	2025-11-21 20:49:59
13	12	L-LIM-001	2000.0000	3	2025-12-01	2025-11-21 20:49:59
14	13	L-ACE-001	3000.0000	3	2026-06-01	2025-11-21 20:49:59
15	14	L-MIE-001	1000.0000	1	2026-07-01	2025-11-21 20:49:59
16	15	L-AZGL-001	5000.0000	1	2026-11-01	2025-11-21 20:49:59
17	16	L-COL-001	100.0000	1	2027-01-01	2025-11-21 20:49:59
18	17	L-CRE-001	2000.0000	3	2025-12-20	2025-11-21 20:49:59
19	18	L-MIE2-001	800.0000	1	2026-07-01	2025-11-21 20:49:59
20	19	L-NUE-001	800.0000	1	2026-05-01	2025-11-21 20:49:59
\.



COPY vanabby.metodo_pago (metodo_pago_id, nombre_metodo) FROM stdin;
1	Efectivo
2	Tarjeta de crédito
3	Transferencia
4	Mercado Pago
\.



COPY vanabby.pago_venta (pago_venta_id, venta_id, metodo_pago_id, monto, pagado_en, registrado_por) FROM stdin;
1	1	1	850.00	2025-11-21 20:49:59	4
2	2	2	1200.00	2025-11-21 20:49:59	4
3	3	1	450.00	2025-11-21 20:49:59	4
4	4	2	980.00	2025-11-21 20:49:59	4
5	5	1	650.00	2025-11-21 20:49:59	4
6	6	2	1300.00	2025-11-21 20:49:59	4
7	7	1	300.00	2025-11-21 20:49:59	4
8	8	3	1100.00	2025-11-21 20:49:59	4
9	9	1	780.00	2025-11-21 20:49:59	4
10	10	2	1020.00	2025-11-21 20:49:59	4
\.



COPY vanabby.paso_receta (paso_id, receta_id, numero_paso, descripcion) FROM stdin;
1	1	1	Mezclar ingredientes secos
2	1	2	Hornear a 180°C
3	1	3	Rellenar con chocolate
4	1	4	Decorar con betún
5	2	1	Preparar base de galleta
6	2	2	Mezclar queso crema
7	2	3	Hornear y refrigerar
8	3	1	Preparar masa
9	3	2	Llenar moldes
10	3	3	Hornear
11	3	4	Decorar (6 unidades)
12	4	1	Mezclar ingredientes
13	4	2	Hornear
14	4	3	Cortar en porciones
15	5	1	Mezclar avena con ingredientes
16	5	2	Dar forma
17	5	3	Hornear
18	6	1	Preparar base
19	6	2	Montar crema
20	6	3	Colocar frutas frescas
21	7	1	Preparar masa Red Velvet
22	7	2	Hornear
23	7	3	Decorar
24	8	1	Preparar mezcla de macarons
25	8	2	Hornear
26	8	3	Rellenar (12 unidades)
27	9	1	Preparar masa
28	9	2	Fermentar
29	9	3	Freír
30	9	4	Glasear
31	10	1	Mezclar ingredientes
32	10	2	Hornear
33	10	3	Glasear con limón
\.



COPY vanabby.pedido (pedido_id, cliente_id, empleado_id, estado_pedido_id, prioridad_id, fecha_pedido, fecha_entrega_programada) FROM stdin;
\.



COPY vanabby.permiso (permiso_id, nombre_permiso, descripcion) FROM stdin;
1	producto.crear	Crear productos en el catálogo
2	producto.editar	Editar información de productos
3	producto.eliminar	Eliminar productos del catálogo
4	producto.ver	Ver productos
5	receta.crear	Crear recetas
6	receta.editar	Editar recetas
7	receta.eliminar	Eliminar recetas
8	receta.ver	Ver recetas
9	inventario.administrar	Administrar inventario y lotes
10	inventario.ver	Ver inventario
11	venta.crear	Registrar ventas
12	venta.editar	Editar ventas
13	venta.cancelar	Cancelar ventas
14	venta.ver	Ver ventas
15	usuario.administrar	Crear y administrar usuarios
16	reporte.ver	Ver reportes
17	envio.ver	Ver pedidos para envío
18	envio.actualizar	Actualizar estado de envío
\.



COPY vanabby.prioridad (prioridad_id, nombre_prioridad) FROM stdin;
\.



COPY vanabby.producto (producto_id, sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en) FROM stdin;
1	P001	Pastel Chocolate	Pastel relleno de chocolate y betún	pastelChocolate.jpg	1	650.00	120	2025-11-21 20:49:59
2	P002	Cheesecake	Cheesecake clásico con base de galleta	cheesecake.jpg	2	450.00	90	2025-11-21 20:49:59
3	P003	Cupcakes Vainilla	Caja 6 cupcakes de vainilla	cupcakesVainilla.jpg	3	120.00	5	2025-11-21 20:49:59
4	P004	Brownie	Brownie de chocolate por pieza	brownie.jpg	4	50.00	15	2025-11-21 20:49:59
5	P005	Galletas Avena	Paquete de 10 galletas de avena	galletasavena.jpg	5	90.00	40	2025-11-21 20:49:59
6	P006	Tarta de Frutas	Tarta con crema y frutas frescas	tartadefrutas.jpg	6	520.00	110	2025-11-21 20:49:59
7	P007	Pastel Red Velvet	Pastel Red Velvet mediano	pastelredvelvet.jpg	1	700.00	130	2025-11-21 20:49:59
8	P008	Macarons	Set 12 macarons surtidos	macarons.jpg	4	240.00	50	2025-11-21 20:49:59
9	P009	Donas Glaseadas	Caja 6 donas variadas	donas_glaseadas.jpg	7	70.00	20	2025-11-21 20:49:59
10	P010	Panqué Limón	Panqué con glaseado de limón	panquélimón.jpg	7	85.00	45	2025-11-21 20:49:59
11	VN-1VJRIY	Donas	Donas de azucar con canela	\N	4	255.00	9	2026-06-02 20:35:45
\.



COPY vanabby.proveedor (proveedor_id, nombre, contacto_nombre, contacto_ap_paterno, contacto_ap_materno, telefono, correo, notas) FROM stdin;
1	Harineras SA	Luis	Pérez	Gonzales	5512345678	ventas@harineras.example	Proveedor de harina
2	LacteosMex	Mariana	Ruiz	Ruiz	5598765432	contacto@lacteos.example	Proveedor de lácteos
\.



COPY vanabby.receta (receta_id, producto_id, rendimiento, tiempo_estimado_min) FROM stdin;
1	1	1	120
2	2	1	90
3	3	6	30
4	4	1	15
5	5	10	40
6	6	1	110
7	7	1	130
8	8	12	50
9	9	6	20
10	10	1	45
\.



COPY vanabby.receta_ingrediente (receta_id, ingrediente_id, cantidad) FROM stdin;
1	1	400.0000
1	2	200.0000
1	3	250.0000
1	6	80.0000
1	8	200.0000
2	2	120.0000
2	9	400.0000
2	10	150.0000
3	1	200.0000
3	2	100.0000
3	4	2.0000
3	5	50.0000
3	7	5.0000
4	1	100.0000
4	2	80.0000
4	6	50.0000
5	2	90.0000
5	14	180.0000
5	16	10.0000
6	1	200.0000
6	11	300.0000
6	17	150.0000
7	1	350.0000
7	2	200.0000
7	16	2.0000
8	1	120.0000
8	2	80.0000
8	7	10.0000
9	1	300.0000
9	2	180.0000
9	13	100.0000
10	1	150.0000
10	12	30.0000
\.



COPY vanabby.rol (rol_id, nombre_rol, descripcion) FROM stdin;
1	ADMIN	Administrador total del sistema
2	GERENTE	Control y supervisión general
3	REPOSTERO	Personal de producción (repostería)
4	CAJERO	Atiende ventas y caja
5	SUPERVISOR	Supervisa la operación
6	MARKETING	Marketing y promociones
7	REPARTIDOR	Entrega de pedidos
\.



COPY vanabby.rol_permiso (rol_id, permiso_id) FROM stdin;
1	1
2	1
1	2
2	2
1	3
2	3
1	4
2	4
5	4
6	4
1	5
2	5
1	6
2	6
1	7
2	7
1	8
2	8
3	8
5	8
1	9
2	9
1	10
2	10
3	10
5	10
1	11
4	11
1	12
2	12
4	12
1	13
1	14
2	14
4	14
5	14
1	15
1	16
2	16
5	16
6	16
1	17
7	17
1	18
7	18
\.



COPY vanabby.unidad_medida (unidad_medida_id, simbolo, descripcion) FROM stdin;
1	g	Gramos
2	kg	Kilogramos
3	ml	Mililitros
4	l	Litros
5	u	Unidad(es)
\.



COPY vanabby.venta (venta_id, empleado_id, cliente_id, metodo_pago_id, estado_venta_id, pedido_id, fecha_venta, fecha_entrega_programada, total) FROM stdin;
1	4	1	1	2	\N	2025-01-10 12:00:00	2025-01-16 01:14:45	850.00
2	4	2	2	1	\N	2025-01-11 12:00:00	2025-01-16 01:20:45	1200.00
3	4	3	1	1	\N	2025-01-12 12:00:00	2025-01-16 01:22:45	450.00
4	4	4	2	1	\N	2025-01-12 12:00:00	2025-01-16 01:30:45	980.00
5	4	5	1	1	\N	2025-01-13 12:00:00	2025-01-16 01:01:45	650.00
6	4	1	2	1	\N	2025-01-13 12:00:00	2025-01-16 01:10:45	1300.00
7	4	2	1	1	\N	2025-01-14 12:00:00	2025-01-16 01:29:45	300.00
8	4	3	3	1	\N	2025-01-14 12:00:00	2025-01-16 01:45:45	1100.00
9	4	4	1	1	\N	2025-01-15 12:00:00	2025-01-16 01:35:45	780.00
10	4	5	2	2	\N	2025-01-15 12:00:00	2025-01-16 01:02:45	1020.00
19	4	6	1	2	\N	2026-05-27 23:41:07	2026-05-30 23:41:14	50.00
20	4	8	1	2	\N	2026-06-02 06:00:00	2026-06-15 06:00:00	6500.00
21	\N	1	1	2	\N	2026-06-02 06:00:00	2026-06-03 06:00:00	1275.00
22	\N	1	1	2	\N	2026-06-02 06:00:00	2026-06-03 06:00:00	1040.00
23	4	9	2	2	\N	2026-06-02 06:00:00	2026-06-03 22:48:18	1680.00
24	4	6	1	2	\N	2026-06-05 06:00:00	2026-06-13 03:30:20	300.00
25	\N	1	1	1	\N	2026-09-08 06:00:00	2026-09-09 06:00:00	1800.00
26	4	10	1	2	\N	2026-09-08 06:00:00	2026-09-18 06:00:00	150.00
27	4	10	1	2	\N	2026-09-08 06:00:00	2026-09-18 06:00:00	150.00
\.



ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_pkey PRIMARY KEY (agenda_id);

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_pkey PRIMARY KEY (anticipo_id);

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_pkey PRIMARY KEY (bloqueo_id);

ALTER TABLE ONLY vanabby.categoria
    ADD CONSTRAINT categoria_pkey PRIMARY KEY (categoria_id);

ALTER TABLE ONLY vanabby.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (cliente_id);

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_pkey PRIMARY KEY (compra_id);

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_pkey PRIMARY KEY (detalle_compra_id);

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_pkey PRIMARY KEY (detalle_venta_id);

ALTER TABLE ONLY vanabby.direccion_cliente
    ADD CONSTRAINT direccion_cliente_pkey PRIMARY KEY (direccion_id);

ALTER TABLE ONLY vanabby.direccion_empleado
    ADD CONSTRAINT direccion_empleado_pkey PRIMARY KEY (direccion_id);

ALTER TABLE ONLY vanabby.direccion_proveedor
    ADD CONSTRAINT direccion_proveedor_pkey PRIMARY KEY (direccion_id);

ALTER TABLE ONLY vanabby.empleado
    ADD CONSTRAINT empleado_pkey PRIMARY KEY (empleado_id);

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_pkey PRIMARY KEY (envio_id);

ALTER TABLE ONLY vanabby.estado_agenda
    ADD CONSTRAINT estado_agenda_pkey PRIMARY KEY (estado_agenda_id);

ALTER TABLE ONLY vanabby.estado_anticipo
    ADD CONSTRAINT estado_anticipo_pkey PRIMARY KEY (estado_anticipo_id);

ALTER TABLE ONLY vanabby.estado_compra
    ADD CONSTRAINT estado_compra_pkey PRIMARY KEY (estado_compra_id);

ALTER TABLE ONLY vanabby.estado_pedido
    ADD CONSTRAINT estado_pedido_pkey PRIMARY KEY (estado_pedido_id);

ALTER TABLE ONLY vanabby.estado_venta
    ADD CONSTRAINT estado_venta_pkey PRIMARY KEY (estado_venta_id);

ALTER TABLE ONLY vanabby.ingrediente
    ADD CONSTRAINT ingrediente_pkey PRIMARY KEY (ingrediente_id);

ALTER TABLE ONLY vanabby.inventario_producto
    ADD CONSTRAINT inventario_producto_pkey PRIMARY KEY (inv_producto_id);

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_pkey PRIMARY KEY (lote_id);

ALTER TABLE ONLY vanabby.metodo_pago
    ADD CONSTRAINT metodo_pago_pkey PRIMARY KEY (metodo_pago_id);

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_pkey PRIMARY KEY (pago_venta_id);

ALTER TABLE ONLY vanabby.paso_receta
    ADD CONSTRAINT paso_receta_pkey PRIMARY KEY (paso_id);

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_pkey PRIMARY KEY (pedido_id);

ALTER TABLE ONLY vanabby.permiso
    ADD CONSTRAINT permiso_pkey PRIMARY KEY (permiso_id);

ALTER TABLE ONLY vanabby.prioridad
    ADD CONSTRAINT prioridad_pkey PRIMARY KEY (prioridad_id);

ALTER TABLE ONLY vanabby.producto
    ADD CONSTRAINT producto_pkey PRIMARY KEY (producto_id);

ALTER TABLE ONLY vanabby.proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (proveedor_id);

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_pkey PRIMARY KEY (receta_id, ingrediente_id);

ALTER TABLE ONLY vanabby.receta
    ADD CONSTRAINT receta_pkey PRIMARY KEY (receta_id);

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_pkey PRIMARY KEY (rol_id, permiso_id);

ALTER TABLE ONLY vanabby.rol
    ADD CONSTRAINT rol_pkey PRIMARY KEY (rol_id);

ALTER TABLE ONLY vanabby.unidad_medida
    ADD CONSTRAINT unidad_medida_pkey PRIMARY KEY (unidad_medida_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_pkey PRIMARY KEY (venta_id);

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_estado_agenda_id_fkey FOREIGN KEY (estado_agenda_id) REFERENCES vanabby.estado_agenda(estado_agenda_id);

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_responsable_empleado_id_fkey FOREIGN KEY (responsable_empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_estado_anticipo_id_fkey FOREIGN KEY (estado_anticipo_id) REFERENCES vanabby.estado_anticipo(estado_anticipo_id);

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_desbloqueado_por_empleado_id_fkey FOREIGN KEY (desbloqueado_por_empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_estado_compra_id_fkey FOREIGN KEY (estado_compra_id) REFERENCES vanabby.estado_compra(estado_compra_id);

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES vanabby.proveedor(proveedor_id);

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_compra_id_fkey FOREIGN KEY (compra_id) REFERENCES vanabby.compra(compra_id);

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);

ALTER TABLE ONLY vanabby.direccion_cliente
    ADD CONSTRAINT direccion_cliente_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);

ALTER TABLE ONLY vanabby.direccion_empleado
    ADD CONSTRAINT direccion_empleado_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.direccion_proveedor
    ADD CONSTRAINT direccion_proveedor_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES vanabby.proveedor(proveedor_id);

ALTER TABLE ONLY vanabby.empleado
    ADD CONSTRAINT empleado_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES vanabby.rol(rol_id);

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_direccion_id_fkey FOREIGN KEY (direccion_id) REFERENCES vanabby.direccion_cliente(direccion_id);

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES vanabby.pedido(pedido_id);

ALTER TABLE ONLY vanabby.ingrediente
    ADD CONSTRAINT ingrediente_unidad_medida_id_fkey FOREIGN KEY (unidad_medida_id) REFERENCES vanabby.unidad_medida(unidad_medida_id);

ALTER TABLE ONLY vanabby.inventario_producto
    ADD CONSTRAINT inventario_producto_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_unidad_medida_id_fkey FOREIGN KEY (unidad_medida_id) REFERENCES vanabby.unidad_medida(unidad_medida_id);

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_registrado_por_fkey FOREIGN KEY (registrado_por) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);

ALTER TABLE ONLY vanabby.paso_receta
    ADD CONSTRAINT paso_receta_receta_id_fkey FOREIGN KEY (receta_id) REFERENCES vanabby.receta(receta_id);

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_estado_pedido_id_fkey FOREIGN KEY (estado_pedido_id) REFERENCES vanabby.estado_pedido(estado_pedido_id);

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_prioridad_id_fkey FOREIGN KEY (prioridad_id) REFERENCES vanabby.prioridad(prioridad_id);

ALTER TABLE ONLY vanabby.producto
    ADD CONSTRAINT producto_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES vanabby.categoria(categoria_id);

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_receta_id_fkey FOREIGN KEY (receta_id) REFERENCES vanabby.receta(receta_id);

ALTER TABLE ONLY vanabby.receta
    ADD CONSTRAINT receta_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_permiso_id_fkey FOREIGN KEY (permiso_id) REFERENCES vanabby.permiso(permiso_id);

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES vanabby.rol(rol_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_estado_venta_id_fkey FOREIGN KEY (estado_venta_id) REFERENCES vanabby.estado_venta(estado_venta_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES vanabby.pedido(pedido_id);


-- =====================================================================================
-- ===== v5: cambios de las notas del proyecto (se puede ejecutar varias veces) =====
-- Envíos con repartidor y mapa, pagos/anticipos sin factura, corte de caja con fondo,
-- borrado lógico de productos y promociones.
-- En una base que ya tenías, aplica solo este bloque:
--   sed -n '/===== v5/,$p' 01_vanabbybd.sql | psql -U postgres -d vanabbybd
-- =====================================================================================

-- 1. Borrado lógico de productos: al "eliminar" solo se marca activo = false.
ALTER TABLE vanabby.producto
    ADD COLUMN IF NOT EXISTS activo boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS eliminado_en timestamp without time zone;

-- 2. Envíos: repartidor responsable (envio.empleado_id), ubicación en el mapa y estado de la entrega.
ALTER TABLE vanabby.direccion_cliente
    ADD COLUMN IF NOT EXISTS latitud numeric(9,6),
    ADD COLUMN IF NOT EXISTS longitud numeric(9,6);

ALTER TABLE vanabby.envio
    ADD COLUMN IF NOT EXISTS latitud numeric(9,6),
    ADD COLUMN IF NOT EXISTS longitud numeric(9,6),
    ADD COLUMN IF NOT EXISTS estado_envio character varying(20) NOT NULL DEFAULT 'Pendiente',
    ADD COLUMN IF NOT EXISTS fecha_programada timestamp without time zone;

ALTER TABLE vanabby.direccion_cliente DROP CONSTRAINT IF EXISTS direccion_cliente_coordenadas_chk;
ALTER TABLE vanabby.direccion_cliente ADD CONSTRAINT direccion_cliente_coordenadas_chk
    CHECK ((latitud IS NULL OR latitud BETWEEN -90 AND 90) AND (longitud IS NULL OR longitud BETWEEN -180 AND 180));

ALTER TABLE vanabby.envio DROP CONSTRAINT IF EXISTS envio_coordenadas_chk;
ALTER TABLE vanabby.envio ADD CONSTRAINT envio_coordenadas_chk
    CHECK ((latitud IS NULL OR latitud BETWEEN -90 AND 90) AND (longitud IS NULL OR longitud BETWEEN -180 AND 180)
           AND ((latitud IS NULL) = (longitud IS NULL)));

ALTER TABLE vanabby.envio DROP CONSTRAINT IF EXISTS envio_estado_chk;
ALTER TABLE vanabby.envio ADD CONSTRAINT envio_estado_chk
    CHECK (estado_envio IN ('Pendiente', 'En camino', 'Entregado', 'Cancelado'));

ALTER TABLE vanabby.envio DROP CONSTRAINT IF EXISTS envio_costo_chk;
ALTER TABLE vanabby.envio ADD CONSTRAINT envio_costo_chk CHECK (costo_envio IS NULL OR costo_envio >= 0);
ALTER TABLE vanabby.envio ADD COLUMN IF NOT EXISTS referencia character varying(80);

CREATE UNIQUE INDEX IF NOT EXISTS envio_pedido_uq ON vanabby.envio (pedido_id);
CREATE INDEX IF NOT EXISTS envio_empleado_idx ON vanabby.envio (empleado_id);

-- 3. Pagos y anticipos (sin facturación fiscal: no hay RFC, razón social ni CFDI).
--    tipo: ANTICIPO, TOTAL o LIQUIDACION (saldo restante). recibido y cambio solo aplican al efectivo.
ALTER TABLE vanabby.pago_venta
    ADD COLUMN IF NOT EXISTS tipo character varying(15) NOT NULL DEFAULT 'TOTAL',
    ADD COLUMN IF NOT EXISTS recibido numeric(12,2),
    ADD COLUMN IF NOT EXISTS cambio numeric(12,2),
    ADD COLUMN IF NOT EXISTS referencia character varying(60),
    ADD COLUMN IF NOT EXISTS contra_entrega boolean NOT NULL DEFAULT false;

ALTER TABLE vanabby.pago_venta DROP CONSTRAINT IF EXISTS pago_venta_valores_chk;
ALTER TABLE vanabby.pago_venta ADD CONSTRAINT pago_venta_valores_chk
    CHECK (monto > 0 AND tipo IN ('ANTICIPO', 'TOTAL', 'LIQUIDACION') AND (cambio IS NULL OR cambio >= 0));

ALTER TABLE vanabby.anticipo DROP CONSTRAINT IF EXISTS anticipo_montos_chk;
ALTER TABLE vanabby.anticipo ADD CONSTRAINT anticipo_montos_chk CHECK (monto_anticipo > 0 AND monto_restante >= 0);

CREATE INDEX IF NOT EXISTS pago_venta_venta_idx ON vanabby.pago_venta (venta_id);

-- 4. Ofertas y promociones. producto_id vacío = aplica a todo el pedido (con monto_minimo).
CREATE TABLE IF NOT EXISTS vanabby.promocion (
    promocion_id serial PRIMARY KEY,
    nombre character varying(120) NOT NULL,
    descripcion text,
    tipo character varying(12) NOT NULL CHECK (tipo IN ('PORCENTAJE', 'MONTO')),
    valor numeric(10,2) NOT NULL CHECK (valor > 0),
    producto_id integer REFERENCES vanabby.producto(producto_id),
    cantidad_minima integer NOT NULL DEFAULT 1 CHECK (cantidad_minima > 0),
    monto_minimo numeric(12,2) NOT NULL DEFAULT 0 CHECK (monto_minimo >= 0),
    fecha_inicio date,
    fecha_fin date,
    activa boolean NOT NULL DEFAULT true,
    creado_en timestamp without time zone NOT NULL DEFAULT now(),
    CONSTRAINT promocion_porcentaje_chk CHECK (tipo <> 'PORCENTAJE' OR valor <= 100),
    CONSTRAINT promocion_fechas_chk CHECK (fecha_inicio IS NULL OR fecha_fin IS NULL OR fecha_inicio <= fecha_fin)
);

ALTER TABLE vanabby.promocion
    ADD COLUMN IF NOT EXISTS descripcion text,
    ADD COLUMN IF NOT EXISTS cantidad_minima integer NOT NULL DEFAULT 1;

-- El pedido guarda cuánto se descontó: precio_unitario conserva el precio de lista.
ALTER TABLE vanabby.venta
    ADD COLUMN IF NOT EXISTS subtotal numeric(12,2),
    ADD COLUMN IF NOT EXISTS descuento numeric(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS promocion_id integer REFERENCES vanabby.promocion(promocion_id);
UPDATE vanabby.venta
    SET subtotal = total + descuento
    WHERE subtotal IS NULL;
ALTER TABLE vanabby.venta
    ALTER COLUMN subtotal SET NOT NULL;

ALTER TABLE vanabby.detalle_venta
    ADD COLUMN IF NOT EXISTS descuento numeric(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS promocion_id integer REFERENCES vanabby.promocion(promocion_id);

-- 5. Corte de caja: con cuánto dinero queda el fondo para el día siguiente (botones rápidos $150, $200 y $300).
CREATE TABLE IF NOT EXISTS vanabby.corte_caja (
    corte_caja_id serial PRIMARY KEY,
    fecha date NOT NULL DEFAULT current_date,
    empleado_id integer REFERENCES vanabby.empleado(empleado_id),
    fondo_inicial numeric(12,2) NOT NULL DEFAULT 0,
    efectivo_cobrado numeric(12,2) NOT NULL DEFAULT 0,
    efectivo_esperado numeric(12,2) NOT NULL,
    efectivo_contado numeric(12,2) NOT NULL CHECK (efectivo_contado >= 0),
    diferencia numeric(12,2) NOT NULL,
    fondo_siguiente_dia numeric(12,2) NOT NULL,
    fondo_contado numeric(12,2) NOT NULL DEFAULT 0,
    fondo_verificado boolean NOT NULL DEFAULT false,
    retiro numeric(12,2) NOT NULL DEFAULT 0,
    notas text,
    creado_en timestamp without time zone NOT NULL DEFAULT now(),
    CONSTRAINT corte_caja_fondo_chk CHECK (fondo_siguiente_dia <= efectivo_contado),
    CONSTRAINT corte_caja_fondo_siguiente_dia_chk CHECK (fondo_siguiente_dia >= 0)
);
ALTER TABLE vanabby.corte_caja
    ADD COLUMN IF NOT EXISTS efectivo_cobrado numeric(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS fondo_contado numeric(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS fondo_verificado boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS retiro numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE vanabby.corte_caja
    DROP CONSTRAINT IF EXISTS corte_caja_fondo_siguiente_dia_check,
    DROP CONSTRAINT IF EXISTS corte_caja_fondo_siguiente_dia_chk,
    ADD CONSTRAINT corte_caja_fondo_siguiente_dia_chk CHECK (fondo_siguiente_dia >= 0);
CREATE INDEX IF NOT EXISTS corte_caja_creado_idx ON vanabby.corte_caja (creado_en DESC);

-- 6. Permisos para el usuario de la aplicación (solo si existe el rol "vanabby", como en LEEME.md).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vanabby') THEN
    GRANT ALL ON ALL TABLES IN SCHEMA vanabby TO vanabby;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA vanabby TO vanabby;
  END IF;
END $$;

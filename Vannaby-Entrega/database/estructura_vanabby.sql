--
-- PostgreSQL database dump
--

\restrict F1I8iRmaMxNEr1rrOGxT4WbJtxE8TkJPnYDD8M2Qt2VylOlSaNOIo2GdFjGr2LD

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
-- Name: vanabby; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA vanabby;


ALTER SCHEMA vanabby OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agenda; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.agenda (
    agenda_id integer NOT NULL,
    venta_id integer,
    fecha_programada timestamp without time zone,
    responsable_empleado_id integer,
    estado_agenda_id integer,
    notas text
);


ALTER TABLE vanabby.agenda OWNER TO postgres;

--
-- Name: anticipo; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.anticipo OWNER TO postgres;

--
-- Name: bloqueo; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.bloqueo OWNER TO postgres;

--
-- Name: categoria; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.categoria (
    categoria_id integer NOT NULL,
    nombre_categoria character varying(80) NOT NULL
);


ALTER TABLE vanabby.categoria OWNER TO postgres;

--
-- Name: cliente; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.cliente (
    cliente_id integer NOT NULL,
    nombre character varying(80) NOT NULL,
    ap_paterno character varying(60),
    ap_materno character varying(60),
    telefono character varying(20),
    correo character varying(120),
    creado_en timestamp without time zone
);


ALTER TABLE vanabby.cliente OWNER TO postgres;

--
-- Name: compra; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.compra (
    compra_id integer NOT NULL,
    proveedor_id integer,
    creado_en timestamp without time zone,
    fecha_esperada date,
    estado_compra_id integer
);


ALTER TABLE vanabby.compra OWNER TO postgres;

--
-- Name: detalle_compra; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.detalle_compra (
    detalle_compra_id integer NOT NULL,
    compra_id integer,
    ingrediente_id integer,
    cantidad numeric(12,4) NOT NULL,
    precio_unitario numeric(12,6) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);


ALTER TABLE vanabby.detalle_compra OWNER TO postgres;

--
-- Name: detalle_venta; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.detalle_venta (
    detalle_venta_id integer NOT NULL,
    venta_id integer,
    producto_id integer,
    cantidad integer NOT NULL,
    precio_unitario numeric(10,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);


ALTER TABLE vanabby.detalle_venta OWNER TO postgres;

--
-- Name: direccion_cliente; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.direccion_cliente OWNER TO postgres;

--
-- Name: direccion_empleado; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.direccion_empleado OWNER TO postgres;

--
-- Name: direccion_proveedor; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.direccion_proveedor OWNER TO postgres;

--
-- Name: empleado; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.empleado OWNER TO postgres;

--
-- Name: envio; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.envio OWNER TO postgres;

--
-- Name: estado_agenda; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.estado_agenda (
    estado_agenda_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);


ALTER TABLE vanabby.estado_agenda OWNER TO postgres;

--
-- Name: estado_anticipo; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.estado_anticipo (
    estado_anticipo_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);


ALTER TABLE vanabby.estado_anticipo OWNER TO postgres;

--
-- Name: estado_compra; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.estado_compra (
    estado_compra_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);


ALTER TABLE vanabby.estado_compra OWNER TO postgres;

--
-- Name: estado_pedido; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.estado_pedido (
    estado_pedido_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);


ALTER TABLE vanabby.estado_pedido OWNER TO postgres;

--
-- Name: estado_venta; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.estado_venta (
    estado_venta_id integer NOT NULL,
    nombre_estado character varying(30) NOT NULL
);


ALTER TABLE vanabby.estado_venta OWNER TO postgres;

--
-- Name: ingrediente; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.ingrediente (
    ingrediente_id integer NOT NULL,
    nombre character varying(150) NOT NULL,
    unidad_medida_id integer NOT NULL,
    costo_por_unidad numeric(12,6)
);


ALTER TABLE vanabby.ingrediente OWNER TO postgres;

--
-- Name: inventario_producto; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.inventario_producto (
    inv_producto_id integer NOT NULL,
    producto_id integer NOT NULL,
    stock_disponible integer NOT NULL,
    stock_minimo integer NOT NULL,
    actualizado_en timestamp without time zone
);


ALTER TABLE vanabby.inventario_producto OWNER TO postgres;

--
-- Name: lote_inventario; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.lote_inventario (
    lote_id integer NOT NULL,
    ingrediente_id integer,
    numero_lote character varying(50),
    cantidad numeric(12,4),
    unidad_medida_id integer,
    fecha_caducidad date,
    creado_en timestamp without time zone
);


ALTER TABLE vanabby.lote_inventario OWNER TO postgres;

--
-- Name: metodo_pago; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.metodo_pago (
    metodo_pago_id integer NOT NULL,
    nombre_metodo character varying(50) NOT NULL
);


ALTER TABLE vanabby.metodo_pago OWNER TO postgres;

--
-- Name: pago_venta; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.pago_venta (
    pago_venta_id integer NOT NULL,
    venta_id integer,
    metodo_pago_id integer,
    monto numeric(12,2) NOT NULL,
    pagado_en timestamp without time zone,
    registrado_por integer
);


ALTER TABLE vanabby.pago_venta OWNER TO postgres;

--
-- Name: paso_receta; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.paso_receta (
    paso_id integer NOT NULL,
    receta_id integer,
    numero_paso integer,
    descripcion character varying(255)
);


ALTER TABLE vanabby.paso_receta OWNER TO postgres;

--
-- Name: pedido; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.pedido (
    pedido_id integer NOT NULL,
    cliente_id integer NOT NULL,
    empleado_id integer NOT NULL,
    estado_pedido_id integer NOT NULL,
    prioridad_id integer NOT NULL,
    fecha_pedido timestamp without time zone NOT NULL,
    fecha_entrega_programada timestamp without time zone
);


ALTER TABLE vanabby.pedido OWNER TO postgres;

--
-- Name: permiso; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.permiso (
    permiso_id integer NOT NULL,
    nombre_permiso character varying(100) NOT NULL,
    descripcion text
);


ALTER TABLE vanabby.permiso OWNER TO postgres;

--
-- Name: prioridad; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.prioridad (
    prioridad_id integer NOT NULL,
    nombre_prioridad character varying(50) NOT NULL
);


ALTER TABLE vanabby.prioridad OWNER TO postgres;

--
-- Name: producto; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.producto OWNER TO postgres;

--
-- Name: proveedor; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.proveedor OWNER TO postgres;

--
-- Name: receta; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.receta (
    receta_id integer NOT NULL,
    producto_id integer,
    rendimiento integer,
    tiempo_estimado_min integer
);


ALTER TABLE vanabby.receta OWNER TO postgres;

--
-- Name: receta_ingrediente; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.receta_ingrediente (
    receta_id integer NOT NULL,
    ingrediente_id integer NOT NULL,
    cantidad numeric(12,4)
);


ALTER TABLE vanabby.receta_ingrediente OWNER TO postgres;

--
-- Name: rol; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.rol (
    rol_id integer NOT NULL,
    nombre_rol character varying(50) NOT NULL,
    descripcion text
);


ALTER TABLE vanabby.rol OWNER TO postgres;

--
-- Name: rol_permiso; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.rol_permiso (
    rol_id integer NOT NULL,
    permiso_id integer NOT NULL
);


ALTER TABLE vanabby.rol_permiso OWNER TO postgres;

--
-- Name: unidad_medida; Type: TABLE; Schema: vanabby; Owner: postgres
--

CREATE TABLE vanabby.unidad_medida (
    unidad_medida_id integer NOT NULL,
    simbolo character varying(10) NOT NULL,
    descripcion character varying(60)
);


ALTER TABLE vanabby.unidad_medida OWNER TO postgres;

--
-- Name: venta; Type: TABLE; Schema: vanabby; Owner: postgres
--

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


ALTER TABLE vanabby.venta OWNER TO postgres;

--
-- Name: agenda agenda_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_pkey PRIMARY KEY (agenda_id);


--
-- Name: anticipo anticipo_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_pkey PRIMARY KEY (anticipo_id);


--
-- Name: bloqueo bloqueo_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_pkey PRIMARY KEY (bloqueo_id);


--
-- Name: categoria categoria_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.categoria
    ADD CONSTRAINT categoria_pkey PRIMARY KEY (categoria_id);


--
-- Name: cliente cliente_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (cliente_id);


--
-- Name: compra compra_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_pkey PRIMARY KEY (compra_id);


--
-- Name: detalle_compra detalle_compra_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_pkey PRIMARY KEY (detalle_compra_id);


--
-- Name: detalle_venta detalle_venta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_pkey PRIMARY KEY (detalle_venta_id);


--
-- Name: direccion_cliente direccion_cliente_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_cliente
    ADD CONSTRAINT direccion_cliente_pkey PRIMARY KEY (direccion_id);


--
-- Name: direccion_empleado direccion_empleado_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_empleado
    ADD CONSTRAINT direccion_empleado_pkey PRIMARY KEY (direccion_id);


--
-- Name: direccion_proveedor direccion_proveedor_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_proveedor
    ADD CONSTRAINT direccion_proveedor_pkey PRIMARY KEY (direccion_id);


--
-- Name: empleado empleado_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.empleado
    ADD CONSTRAINT empleado_pkey PRIMARY KEY (empleado_id);


--
-- Name: envio envio_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_pkey PRIMARY KEY (envio_id);


--
-- Name: estado_agenda estado_agenda_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.estado_agenda
    ADD CONSTRAINT estado_agenda_pkey PRIMARY KEY (estado_agenda_id);


--
-- Name: estado_anticipo estado_anticipo_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.estado_anticipo
    ADD CONSTRAINT estado_anticipo_pkey PRIMARY KEY (estado_anticipo_id);


--
-- Name: estado_compra estado_compra_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.estado_compra
    ADD CONSTRAINT estado_compra_pkey PRIMARY KEY (estado_compra_id);


--
-- Name: estado_pedido estado_pedido_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.estado_pedido
    ADD CONSTRAINT estado_pedido_pkey PRIMARY KEY (estado_pedido_id);


--
-- Name: estado_venta estado_venta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.estado_venta
    ADD CONSTRAINT estado_venta_pkey PRIMARY KEY (estado_venta_id);


--
-- Name: ingrediente ingrediente_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.ingrediente
    ADD CONSTRAINT ingrediente_pkey PRIMARY KEY (ingrediente_id);


--
-- Name: inventario_producto inventario_producto_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.inventario_producto
    ADD CONSTRAINT inventario_producto_pkey PRIMARY KEY (inv_producto_id);


--
-- Name: lote_inventario lote_inventario_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_pkey PRIMARY KEY (lote_id);


--
-- Name: metodo_pago metodo_pago_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.metodo_pago
    ADD CONSTRAINT metodo_pago_pkey PRIMARY KEY (metodo_pago_id);


--
-- Name: pago_venta pago_venta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_pkey PRIMARY KEY (pago_venta_id);


--
-- Name: paso_receta paso_receta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.paso_receta
    ADD CONSTRAINT paso_receta_pkey PRIMARY KEY (paso_id);


--
-- Name: pedido pedido_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_pkey PRIMARY KEY (pedido_id);


--
-- Name: permiso permiso_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.permiso
    ADD CONSTRAINT permiso_pkey PRIMARY KEY (permiso_id);


--
-- Name: prioridad prioridad_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.prioridad
    ADD CONSTRAINT prioridad_pkey PRIMARY KEY (prioridad_id);


--
-- Name: producto producto_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.producto
    ADD CONSTRAINT producto_pkey PRIMARY KEY (producto_id);


--
-- Name: proveedor proveedor_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (proveedor_id);


--
-- Name: receta_ingrediente receta_ingrediente_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_pkey PRIMARY KEY (receta_id, ingrediente_id);


--
-- Name: receta receta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.receta
    ADD CONSTRAINT receta_pkey PRIMARY KEY (receta_id);


--
-- Name: rol_permiso rol_permiso_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_pkey PRIMARY KEY (rol_id, permiso_id);


--
-- Name: rol rol_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.rol
    ADD CONSTRAINT rol_pkey PRIMARY KEY (rol_id);


--
-- Name: unidad_medida unidad_medida_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.unidad_medida
    ADD CONSTRAINT unidad_medida_pkey PRIMARY KEY (unidad_medida_id);


--
-- Name: venta venta_pkey; Type: CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_pkey PRIMARY KEY (venta_id);


--
-- Name: agenda agenda_estado_agenda_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_estado_agenda_id_fkey FOREIGN KEY (estado_agenda_id) REFERENCES vanabby.estado_agenda(estado_agenda_id);


--
-- Name: agenda agenda_responsable_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_responsable_empleado_id_fkey FOREIGN KEY (responsable_empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: agenda agenda_venta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.agenda
    ADD CONSTRAINT agenda_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);


--
-- Name: anticipo anticipo_cliente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);


--
-- Name: anticipo anticipo_estado_anticipo_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_estado_anticipo_id_fkey FOREIGN KEY (estado_anticipo_id) REFERENCES vanabby.estado_anticipo(estado_anticipo_id);


--
-- Name: anticipo anticipo_metodo_pago_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);


--
-- Name: anticipo anticipo_venta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.anticipo
    ADD CONSTRAINT anticipo_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);


--
-- Name: bloqueo bloqueo_cliente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);


--
-- Name: bloqueo bloqueo_desbloqueado_por_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_desbloqueado_por_empleado_id_fkey FOREIGN KEY (desbloqueado_por_empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: bloqueo bloqueo_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.bloqueo
    ADD CONSTRAINT bloqueo_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: compra compra_estado_compra_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_estado_compra_id_fkey FOREIGN KEY (estado_compra_id) REFERENCES vanabby.estado_compra(estado_compra_id);


--
-- Name: compra compra_proveedor_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.compra
    ADD CONSTRAINT compra_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES vanabby.proveedor(proveedor_id);


--
-- Name: detalle_compra detalle_compra_compra_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_compra_id_fkey FOREIGN KEY (compra_id) REFERENCES vanabby.compra(compra_id);


--
-- Name: detalle_compra detalle_compra_ingrediente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_compra
    ADD CONSTRAINT detalle_compra_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);


--
-- Name: detalle_venta detalle_venta_producto_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);


--
-- Name: detalle_venta detalle_venta_venta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.detalle_venta
    ADD CONSTRAINT detalle_venta_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);


--
-- Name: direccion_cliente direccion_cliente_cliente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_cliente
    ADD CONSTRAINT direccion_cliente_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);


--
-- Name: direccion_empleado direccion_empleado_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_empleado
    ADD CONSTRAINT direccion_empleado_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: direccion_proveedor direccion_proveedor_proveedor_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.direccion_proveedor
    ADD CONSTRAINT direccion_proveedor_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES vanabby.proveedor(proveedor_id);


--
-- Name: empleado empleado_rol_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.empleado
    ADD CONSTRAINT empleado_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES vanabby.rol(rol_id);


--
-- Name: envio envio_direccion_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_direccion_id_fkey FOREIGN KEY (direccion_id) REFERENCES vanabby.direccion_cliente(direccion_id);


--
-- Name: envio envio_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: envio envio_pedido_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.envio
    ADD CONSTRAINT envio_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES vanabby.pedido(pedido_id);


--
-- Name: ingrediente ingrediente_unidad_medida_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.ingrediente
    ADD CONSTRAINT ingrediente_unidad_medida_id_fkey FOREIGN KEY (unidad_medida_id) REFERENCES vanabby.unidad_medida(unidad_medida_id);


--
-- Name: inventario_producto inventario_producto_producto_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.inventario_producto
    ADD CONSTRAINT inventario_producto_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);


--
-- Name: lote_inventario lote_inventario_ingrediente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);


--
-- Name: lote_inventario lote_inventario_unidad_medida_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.lote_inventario
    ADD CONSTRAINT lote_inventario_unidad_medida_id_fkey FOREIGN KEY (unidad_medida_id) REFERENCES vanabby.unidad_medida(unidad_medida_id);


--
-- Name: pago_venta pago_venta_metodo_pago_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);


--
-- Name: pago_venta pago_venta_registrado_por_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_registrado_por_fkey FOREIGN KEY (registrado_por) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: pago_venta pago_venta_venta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pago_venta
    ADD CONSTRAINT pago_venta_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES vanabby.venta(venta_id);


--
-- Name: paso_receta paso_receta_receta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.paso_receta
    ADD CONSTRAINT paso_receta_receta_id_fkey FOREIGN KEY (receta_id) REFERENCES vanabby.receta(receta_id);


--
-- Name: pedido pedido_cliente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);


--
-- Name: pedido pedido_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: pedido pedido_estado_pedido_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_estado_pedido_id_fkey FOREIGN KEY (estado_pedido_id) REFERENCES vanabby.estado_pedido(estado_pedido_id);


--
-- Name: pedido pedido_prioridad_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.pedido
    ADD CONSTRAINT pedido_prioridad_id_fkey FOREIGN KEY (prioridad_id) REFERENCES vanabby.prioridad(prioridad_id);


--
-- Name: producto producto_categoria_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.producto
    ADD CONSTRAINT producto_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES vanabby.categoria(categoria_id);


--
-- Name: receta_ingrediente receta_ingrediente_ingrediente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_ingrediente_id_fkey FOREIGN KEY (ingrediente_id) REFERENCES vanabby.ingrediente(ingrediente_id);


--
-- Name: receta_ingrediente receta_ingrediente_receta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.receta_ingrediente
    ADD CONSTRAINT receta_ingrediente_receta_id_fkey FOREIGN KEY (receta_id) REFERENCES vanabby.receta(receta_id);


--
-- Name: receta receta_producto_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.receta
    ADD CONSTRAINT receta_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES vanabby.producto(producto_id);


--
-- Name: rol_permiso rol_permiso_permiso_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_permiso_id_fkey FOREIGN KEY (permiso_id) REFERENCES vanabby.permiso(permiso_id);


--
-- Name: rol_permiso rol_permiso_rol_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.rol_permiso
    ADD CONSTRAINT rol_permiso_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES vanabby.rol(rol_id);


--
-- Name: venta venta_cliente_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES vanabby.cliente(cliente_id);


--
-- Name: venta venta_empleado_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES vanabby.empleado(empleado_id);


--
-- Name: venta venta_estado_venta_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_estado_venta_id_fkey FOREIGN KEY (estado_venta_id) REFERENCES vanabby.estado_venta(estado_venta_id);


--
-- Name: venta venta_metodo_pago_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_metodo_pago_id_fkey FOREIGN KEY (metodo_pago_id) REFERENCES vanabby.metodo_pago(metodo_pago_id);


--
-- Name: venta venta_pedido_id_fkey; Type: FK CONSTRAINT; Schema: vanabby; Owner: postgres
--

ALTER TABLE ONLY vanabby.venta
    ADD CONSTRAINT venta_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES vanabby.pedido(pedido_id);


--
-- PostgreSQL database dump complete
--

\unrestrict F1I8iRmaMxNEr1rrOGxT4WbJtxE8TkJPnYDD8M2Qt2VylOlSaNOIo2GdFjGr2LD


-- Campos de Almacen
ALTER TABLE vanabby.ingrediente
    ADD COLUMN IF NOT EXISTS categoria VARCHAR(60) NOT NULL DEFAULT 'Otros',
    ADD COLUMN IF NOT EXISTS stock_minimo NUMERIC(12,4) NOT NULL DEFAULT 0;


-- Campos de cancelacion de pedidos
ALTER TABLE vanabby.pedido
    ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT,
    ADD COLUMN IF NOT EXISTS comentario_cancelacion TEXT;


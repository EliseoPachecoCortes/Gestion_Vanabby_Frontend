/* ===== Envíos ===== */
(() => {
    "use strict";

    const { $, normalizar, moneda } = Vanabby;
    const D = Vanabby.dinero;

    const tablaEnvios = $("tabla-envios");
    const filasEnvios = () => [...tablaEnvios.querySelectorAll("tr[data-id]")];

    const buscarEnvio = $("buscar-envio");
    const modalEstado = $("modal-estado-envio");
    const formularioEnvio = $("formulario-envio");
    const campoPedido = $("envio-pedido");
    const contadorEnvios = $("contador-envios");

    // Texto inicial del contador (se restaura al borrar la búsqueda).
    const textoContadorInicial = contadorEnvios.textContent;

    let envioSeleccionado = filasEnvios()[0] ?? null;
    let modoFormulario = "registrar";

    const CLASES_ESTADO = {
        "Pendiente": "estado-pendiente",
        "En camino": "estado-camino",
        "Entregado": "estado-entregado"
    };

    const claseEstado = (estado) => `badge ${CLASES_ESTADO[estado] ?? ""}`.trim();

    // Navegación visual

    const mostrarVista = (nombre) => Vanabby.cambiarVista("vista-envios", nombre);

    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-ir]");

        if (!boton) return;

        const fila = boton.closest("tr[data-id]");

        if (fila) {
            envioSeleccionado = fila;
        }

        const destino = boton.dataset.ir;

        if (destino === "detalle") {
            cargarDetalle();
            mostrarVista("detalle");
            montarMapaDetalle();
        } else if (destino === "registrar" || destino === "editar") {
            prepararFormulario(destino);
            mostrarVista("formulario");
            montarMapaFormulario();
        } else if (boton.id === "guardar-formulario") {
            // "Registrar envío" / "Guardar cambios": valida y guarda antes de volver al listado.
            if (guardarEnvio()) mostrarVista(destino);
        } else {
            mostrarVista(destino);
        }
    });

    // Detalles del envío

    function cargarDetalle() {
        if (!envioSeleccionado) return;

        const envio = envioSeleccionado.dataset;

        Vanabby.rellenarTextos({
            "detalle-cliente": "cliente",
            "detalle-direccion": "direccion",
            "detalle-telefono": "telefono",
            "detalle-repartidor": "repartidor",
            "detalle-hora": "hora",
            "detalle-estado-texto": "estado",
            "detalle-observaciones": "observaciones"
        }, envio);

        $("detalle-repartidor").textContent = envio.repartidor || "Sin asignar";
        $("detalle-saldo").textContent = saldoDeEnvio(envioSeleccionado) > 0
            ? `Saldo por cobrar: ${moneda(D.deCentavos(saldoDeEnvio(envioSeleccionado)))}`
            : "Liquidado";
        $("detalle-coordenadas").textContent = envio.lat && envio.lng
            ? `Coordenadas: ${envio.lat}, ${envio.lng}`
            : "Sin ubicación marcada en el mapa.";

        $("detalle-pedido").textContent = `Pedido #${envio.id}`;
        $("detalle-id").textContent = `#${envio.id}`;
        $("detalle-fecha").textContent = Vanabby.fechaLegibleISO(envio.fecha);

        const etiqueta = $("detalle-estado");

        etiqueta.textContent = envio.estado ?? "—";
        etiqueta.className = claseEstado(envio.estado);
    }

    // Formulario compartido de registro y edición

    function llenarFormulario(envio) {
        campoPedido.value = envio.id;

        Vanabby.rellenarCampos({
            "envio-cliente": "cliente",
            "envio-direccion": "direccion",
            "envio-cp": "cp",
            "envio-colonia": "colonia",
            "envio-ciudad": "ciudad",
            "envio-estado": "estado_geo",
            "envio-telefono": "telefono",
            "envio-fecha": "fecha",
            "envio-hora": "hora",
            "envio-repartidor": "repartidor",
            "envio-observaciones": "observaciones",
            "envio-lat": "lat",
            "envio-lng": "lng"
        }, envio);

        // Al registrar, el repartidor se elige a propósito (no se hereda de otro pedido).
        if (modoFormulario === "registrar") $("envio-repartidor").value = "";
    }

    function prepararFormulario(modo) {
        const editar = modo === "editar";

        modoFormulario = modo;

        if (!editar) {
            envioSeleccionado = filasEnvios()[0] ?? null;
            formularioEnvio.reset();
        }

        $("titulo-formulario").textContent = editar ? "Editar envío" : "Registrar envío";

        $("descripcion-formulario").textContent = editar
            ? "Modificar la información de la entrega."
            : "Asignar una entrega a partir de un pedido existente.";

        $("titulo-datos-envio").textContent = editar
            ? "Actualizar información"
            : "Información del envío";

        $("texto-guardar-formulario").textContent = editar ? "Guardar cambios" : "Registrar envío";

        // El pedido no se puede cambiar al editar.
        campoPedido.disabled = editar;

        if (envioSeleccionado) {
            llenarFormulario(envioSeleccionado.dataset);
        }
    }

    // Mostrar datos del pedido elegido durante el registro

    campoPedido.addEventListener("change", () => {
        const fila = filasEnvios().find((envio) => envio.dataset.id === campoPedido.value);

        if (fila) {
            envioSeleccionado = fila;
            llenarFormulario(fila.dataset);
            montarMapaFormulario();
        }
    });

    // ===== Mapa de entrega (Leaflet + OpenStreetMap) =====

    const CENTRO_MAPA = [17.0731, -96.7189]; // Oaxaca de Juárez
    const hayMapa = () => typeof window.L !== "undefined" && typeof window.L.map === "function";
    const mapas = {};
    const URL_TILES_CARTO = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
    const URL_TILES_RESPALDO = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";

    function mostrarAvisoMapa(mensaje, tipo = "danger") {
        const aviso = $("aviso-mapa-direccion");

        aviso.textContent = mensaje;
        aviso.className = `d-block mb-2 text-${tipo}`;
        aviso.hidden = !mensaje;
    }

    function crearMapa(id, interactivo) {
        const contenedor = $(id);

        if (!hayMapa()) {
            // Sin conexión no hay mapa: se puede capturar la latitud y la longitud a mano.
            contenedor.classList.add("sin-mapa");
            contenedor.textContent = "El mapa no está disponible sin conexión. Captura la latitud y la longitud manualmente.";

            return null;
        }

        if (!mapas[id]) {
            const mapa = window.L.map(id).setView(CENTRO_MAPA, 13);
            const capaPrincipal = window.L.tileLayer(URL_TILES_CARTO, {
                subdomains: "abcd",
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap contributors &copy; CARTO"
            });
            let respaldoActivado = false;

            capaPrincipal.on("tileerror", () => {
                if (respaldoActivado) return;

                respaldoActivado = true;
                capaPrincipal.remove();
                window.L.tileLayer(URL_TILES_RESPALDO, {
                    maxZoom: 19,
                    attribution: "Tiles &copy; Esri"
                }).addTo(mapa);
            });
            capaPrincipal.addTo(mapa);

            mapas[id] = { mapa, marca: null };

            if (interactivo) mapa.on("click", (evento) => fijarPunto(evento.latlng.lat, evento.latlng.lng));
        }

        // El contenedor estaba oculto al crearse: se recalcula su tamaño al mostrarse.
        setTimeout(() => mapas[id].mapa.invalidateSize(), 150);

        return mapas[id];
    }

    function ponerMarca(id, punto, arrastrable) {
        const m = mapas[id];

        if (!m) return;

        if (!punto) {
            m.marca?.remove();
            m.marca = null;
            m.mapa.setView(CENTRO_MAPA, 13);

            return;
        }

        if (!m.marca) {
            m.marca = window.L.marker([punto.lat, punto.lng], { draggable: arrastrable }).addTo(m.mapa);

            if (arrastrable) {
                m.marca.on("dragend", () => {
                    const { lat, lng } = m.marca.getLatLng();

                    fijarPunto(lat, lng, false);
                });
            }
        } else {
            m.marca.setLatLng([punto.lat, punto.lng]);
        }

        m.mapa.setView([punto.lat, punto.lng], Math.max(m.mapa.getZoom(), 16));
    }

    // Lee latitud y longitud de los campos: { punto } | { vacio: true } | { error }
    function leerPunto(lat, lng) {
        if (!String(lat).trim() && !String(lng).trim()) return { vacio: true };
        if (!String(lat).trim() || !String(lng).trim()) return { error: "Indica la latitud y la longitud, o quita la ubicación." };

        const la = Number(lat);
        const lo = Number(lng);

        if (!Number.isFinite(la) || !Number.isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
            return { error: "La ubicación del mapa no es válida." };
        }

        return { punto: { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(lo * 1e6) / 1e6 } };
    }

    // Marca el punto elegido: actualiza los campos y (si se pide) mueve el marcador.
    function fijarPunto(lat, lng, mover = true) {
        const punto = { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };

        $("envio-lat").value = punto.lat;
        $("envio-lng").value = punto.lng;

        if (mover) ponerMarca("mapa-formulario", punto, true);
    }

    function montarMapaFormulario() {
        if (!crearMapa("mapa-formulario", true)) return;

        const leido = leerPunto($("envio-lat").value, $("envio-lng").value);

        ponerMarca("mapa-formulario", leido.punto ?? null, true);
    }

    function montarMapaDetalle() {
        if (!crearMapa("mapa-detalle", false) || !envioSeleccionado) return;

        const { lat, lng } = envioSeleccionado.dataset;

        ponerMarca("mapa-detalle", leerPunto(lat ?? "", lng ?? "").punto ?? null, false);
    }

    let temporizadorMapa = null;
    window.addEventListener("resize", () => {
        clearTimeout(temporizadorMapa);
        temporizadorMapa = setTimeout(() => {
            Object.values(mapas).forEach((mapa) => {
                mapa.mapa?.invalidateSize();
            });
        }, 150);
    });

    ["envio-lat", "envio-lng"].forEach((id) => $(id).addEventListener("change", () => {
        const leido = leerPunto($("envio-lat").value, $("envio-lng").value);

        if (leido.punto) ponerMarca("mapa-formulario", leido.punto, true);
    }));

    $("quitar-ubicacion").addEventListener("click", () => {
        $("envio-lat").value = "";
        $("envio-lng").value = "";
        ponerMarca("mapa-formulario", null, true);
    });

    // Busca la dirección escrita en OpenStreetMap (Nominatim) y coloca el marcador.
    $("buscar-en-mapa").addEventListener("click", async () => {
        const direccion = $("envio-direccion").value.trim();

        mostrarAvisoMapa("");

        if (!direccion) {
            mostrarAvisoMapa("Escribe la dirección de entrega para buscarla.");
            return;
        }
        if (!hayMapa()) {
            mostrarAvisoMapa("El mapa no está disponible sin conexión.");
            return;
        }

        try {
            const consulta = /oaxaca/i.test(direccion) ? direccion : `${direccion}, Oaxaca`;
            const respuesta = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=mx&q=${encodeURIComponent(consulta)}`, {
                headers: { Accept: "application/json" }
            });

            if (!respuesta.ok) throw new Error(`Nominatim respondió con HTTP ${respuesta.status}.`);

            const resultados = await respuesta.json();
            const encontrado = Array.isArray(resultados) ? resultados[0] : null;

            if (!encontrado || !Number.isFinite(Number(encontrado.lat)) || !Number.isFinite(Number(encontrado.lon))) {
                mostrarAvisoMapa("No se encontró esa dirección. Marca el punto directamente en el mapa.");
                return;
            }

            fijarPunto(Number(encontrado.lat), Number(encontrado.lon));
            mostrarAvisoMapa("Ubicación encontrada.", "success");
        } catch (error) {
            console.error("No se pudo consultar Nominatim para la dirección de entrega.", error);
            mostrarAvisoMapa("No se pudo buscar la dirección. Marca el punto directamente en el mapa.");
        }
    });

    // ===== Cobro del saldo al entregar =====

    const val = (id) => $(id).value.trim();
    const saldoDeEnvio = (fila) =>
        Math.max(D.aCentavos(Number(fila?.dataset.total) || 0) - D.aCentavos(Number(fila?.dataset.pagado) || 0), 0);
    const tipoCobro = () => D.tipoMetodo($("cobro-metodo").value);

    // Solo se cobra cuando se va a marcar "Entregado" y todavía queda saldo.
    const requiereCobro = () =>
        Boolean(envioSeleccionado) && $("nuevo-estado").value === "Entregado"
        && envioSeleccionado.dataset.estado !== "Entregado" && saldoDeEnvio(envioSeleccionado) > 0;

    function cobroEnvio() {
        const tipo = tipoCobro();

        return D.resolverCobro(tipo, saldoDeEnvio(envioSeleccionado), tipo === "efectivo" ? val("cobro-recibido") : val("cobro-transferido"));
    }

    // Efectivo: muestra el cambio. Transferencia: nunca hay cambio; si falta dinero avisa y bloquea la entrega.
    function actualizarCobro() {
        const panel = $("cobro-entrega");
        const pide = requiereCobro();

        panel.classList.toggle("d-none", !pide);

        if (!pide) return;

        const d = envioSeleccionado.dataset;
        const tipo = tipoCobro();
        const r = cobroEnvio();

        $("cobro-total").textContent = moneda(Number(d.total) || 0);
        $("cobro-pagado").textContent = moneda(Number(d.pagado) || 0);
        $("cobro-saldo").textContent = moneda(D.deCentavos(saldoDeEnvio(envioSeleccionado)));
        $("cobro-efectivo").classList.toggle("d-none", tipo !== "efectivo");
        $("cobro-transferencia").classList.toggle("d-none", tipo !== "transferencia");

        const cambio = $("cobro-cambio");
        const aviso = $("cobro-aviso");

        if (tipo === "efectivo") {
            cambio.className = `aviso-cobro mt-2 mb-0 ${r.incompleto ? "aviso-cobro--error" : "aviso-cobro--info"}`;
            cambio.textContent = r.incompleto
                ? `Faltan ${moneda(D.deCentavos(r.faltaC))} para liquidar el saldo.`
                : `Cambio a devolver: ${moneda(D.deCentavos(r.cambioC ?? 0))}`;
            aviso.hidden = true;
        } else if (tipo === "transferencia") {
            aviso.hidden = !(val("cobro-transferido") && r.error);
            aviso.textContent = r.error ?? "";
        } else {
            aviso.hidden = true;
        }
    }

    $("cobro-metodo").addEventListener("change", actualizarCobro);
    $("cobro-recibido").addEventListener("input", actualizarCobro);
    $("cobro-transferido").addEventListener("input", actualizarCobro);
    $("nuevo-estado").addEventListener("change", actualizarCobro);

    // Modal de actualización de estado

    modalEstado.addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest("tr[data-id]");

        if (fila) {
            envioSeleccionado = fila;
        }

        if (!envioSeleccionado) return;

        const envio = envioSeleccionado.dataset;

        $("estado-pedido").textContent = `#${envio.id}`;
        $("estado-cliente").textContent = envio.cliente;

        const etiqueta = $("estado-actual");

        etiqueta.textContent = envio.estado ?? "—";
        etiqueta.className = claseEstado(envio.estado);

        $("nuevo-estado").value = "Entregado";
        $("notas-estado").value = "";
        ["cobro-recibido", "cobro-transferido", "cobro-referencia"].forEach((id) => { $(id).value = ""; });
        actualizarCobro();
    });

    // Búsqueda visual por número de pedido o cliente

    buscarEnvio.addEventListener("input", filtrarEnvios);

    function filtrarEnvios() {
        const filas = filasEnvios();
        const busqueda = normalizar(buscarEnvio.value);

        const visibles = Vanabby.filtrarFilas(
            filas,
            (fila) => normalizar(`${fila.dataset.id} ${fila.dataset.cliente}`).includes(busqueda)
        );

        contadorEnvios.textContent = busqueda
            ? `Mostrando ${visibles} de ${filas.length} envíos de ejemplo`
            : textoContadorInicial;

        $("sin-envios").hidden = visibles !== 0;
    }

    // Pinta los datos de un envío en su fila de la tabla

    function pintarFila(fila, envio) {
        Object.assign(fila.dataset, envio);

        const celdas = fila.children;

        celdas[1].textContent = envio.cliente;
        celdas[2].textContent = envio.direccion;
        celdas[3].textContent = envio.repartidor || "Sin asignar";
        celdas[4].textContent = Vanabby.fechaLegibleISO(envio.fecha, "—");

        const etiqueta = celdas[5].querySelector(".badge");

        etiqueta.textContent = envio.estado;
        etiqueta.className = claseEstado(envio.estado);
    }

    // Registrar o editar un envío (el pedido ya existe: se le asigna la entrega)

    function guardarEnvio() {
        const fila = modoFormulario === "editar"
            ? envioSeleccionado
            : filasEnvios().find((envio) => envio.dataset.id === campoPedido.value);

        const datos = {
            cliente: $("envio-cliente").value.trim(),
            direccion: $("envio-direccion").value.trim(),
            cp: $("envio-cp").value.trim(),
            colonia: $("envio-colonia").value.trim(),
            ciudad: $("envio-ciudad").value.trim(),
            estado_geo: $("envio-estado").value.trim(),
            telefono: $("envio-telefono").value.trim(),
            fecha: $("envio-fecha").value,
            hora: $("envio-hora").value,
            repartidor: $("envio-repartidor").value,
            observaciones: $("envio-observaciones").value.trim(),
            lat: $("envio-lat").value.trim(),
            lng: $("envio-lng").value.trim()
        };

        if (!fila) {
            Vanabby.toast("Selecciona un pedido para asignar el envío.", "error");
            return false;
        }

        if (!datos.direccion) {
            Vanabby.toast("Escribe la dirección de entrega.", "error");
            return false;
        }

        if (!datos.fecha || !datos.hora) {
            Vanabby.toast("Indica la fecha y la hora de entrega.", "error");
            return false;
        }

        if (!datos.repartidor) {
            Vanabby.toast("Elige al repartidor responsable del envío.", "error");
            return false;
        }

        const ubicacion = leerPunto(datos.lat, datos.lng);

        if (ubicacion.error) {
            Vanabby.toast(ubicacion.error, "error");
            return false;
        }

        if (ubicacion.vacio) {
            Vanabby.toast("Marca en el mapa la ubicación de entrega del cliente.", "error");
            return false;
        }

        datos.lat = String(ubicacion.punto.lat);
        datos.lng = String(ubicacion.punto.lng);

        if (modoFormulario === "registrar" && fila.dataset.estado === "Entregado") {
            Vanabby.toast(`El pedido #${fila.dataset.id} ya fue entregado.`, "error");
            return false;
        }

        pintarFila(fila, { ...fila.dataset, ...datos });
        envioSeleccionado = fila;
        cargarDetalle();

        Vanabby.toast(
            modoFormulario === "editar"
                ? `Envío #${fila.dataset.id} actualizado.`
                : `Envío #${fila.dataset.id} registrado para ${datos.repartidor}.`,
            "ok"
        );

        return true;
    }

    // Guardar el nuevo estado del envío

    $("guardar-estado").addEventListener("click", () => {
        if (!envioSeleccionado) return;

        const nuevo = $("nuevo-estado").value;
        const notas = $("notas-estado").value.trim();
        const envio = envioSeleccionado.dataset;

        if (nuevo === envio.estado) {
            return Vanabby.toast(`El envío #${envio.id} ya está "${nuevo}".`, "error");
        }

        // No se entrega el pastel mientras quede saldo: hay que cobrarlo completo (efectivo o transferencia).
        let cobro = null;
        const saldoPrevio = saldoDeEnvio(envioSeleccionado);

        if (requiereCobro()) {
            if (tipoCobro() === "transferencia" && !val("cobro-referencia")) {
                return Vanabby.toast("Escribe la referencia de la transferencia.", "error");
            }

            cobro = cobroEnvio();

            if (cobro.error) {
                $("cobro-aviso").hidden = false;
                $("cobro-aviso").textContent = cobro.error;

                return Vanabby.toast(cobro.error, "error");
            }
        }

        Vanabby.auditar("Cambio de estado del envío", {
            registro: `Envío #${envio.id}`,
            antes: envio.estado,
            despues: cobro ? `${nuevo} · saldo ${moneda(D.deCentavos(saldoPrevio))} cobrado con ${$("cobro-metodo").value}` : nuevo
        });

        pintarFila(envioSeleccionado, {
            ...envio,
            estado: nuevo,
            observaciones: notas || envio.observaciones,
            pagado: cobro ? envio.total : envio.pagado
        });

        cargarDetalle();
        Vanabby.cerrarModalBootstrap(modalEstado);
        Vanabby.toast(
            cobro
                ? `Envío #${envio.id} entregado. Saldo cobrado: ${moneda(D.deCentavos(saldoPrevio))}${cobro.cambioC ? ` · cambio ${moneda(D.deCentavos(cobro.cambioC))}` : ""}.`
                : `Envío #${envio.id}: estado actualizado a "${nuevo}".`,
            "ok"
        );
    });

    // Mantener los formularios como demostración visual

    Vanabby.bloquearEnvios();

    // Inicialización

    cargarDetalle();
})();

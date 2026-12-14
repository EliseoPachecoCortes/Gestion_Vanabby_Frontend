/* ===== Pagos ===== */
(() => {
    "use strict";

    const { $, normalizar, moneda } = Vanabby;
    const D = Vanabby.dinero;

    const formularioPago = $("formulario-pago");

    const buscarPago = $("buscar-pago");
    const filtroPagos = $("filtro-pagos");
    const tablaPagos = $("tabla-pagos");
    const filasPagos = () => [...tablaPagos.querySelectorAll(".fila-pago")];
    // La primera fila sirve de plantilla para los pagos nuevos (conserva sus botones).
    const plantillaFila = tablaPagos.querySelector(".fila-pago")?.cloneNode(true) ?? null;
    let pagoSeleccionado = null;

    const conteoReal = $("conteo-real");
    const diferenciaCaja = $("diferencia-caja");
    const diferenciaFinal = $("diferencia-final");

    const NOMBRES_METODO = {
        tarjeta: "Tarjeta",
        efectivo: "Efectivo",
        transferencia: "Transferencia"
    };

    const metodoSeleccionado = () =>
        document.querySelector('input[name="metodo-pago"]:checked');

    // Fecha del turno (la fecha de la barra superior la pinta common.js)

    const fechaTurno = new Intl.DateTimeFormat("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(new Date());

    document.querySelectorAll(".fecha-turno").forEach((elemento) => {
        elemento.textContent = fechaTurno;
    });

    // Navegación entre pantallas

    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-ir]");

        if (!boton) return;

        // Para cerrar caja se valida el conteo, el fondo del día siguiente y que el fondo se haya contado.
        const cierraCaja = boton.id === "cerrar-caja";

        if (cierraCaja) return cerrarCaja();

        const fila = boton.closest(".fila-pago");

        if (boton.dataset.ir === "nuevo") {
            if (fila && fila.dataset.estado !== "pendiente")
                return Vanabby.toast("Esta venta no admite un nuevo pago desde este formulario.", "error");

            if (!prepararNuevo(fila?.dataset.ventaId)) return;
        }

        if (boton.dataset.ir === "exito" && fila)
            mostrarRecibo(fila);

        Vanabby.cambiarVista("vista-pagos", boton.dataset.ir);

        if (boton.dataset.ir === "corte") cargarResumenCaja();

    });

    // Búsqueda y filtros del historial

    const paginacionPagos = Vanabby.paginacion;
    const paginadoPagos = { pagina: 1, porPagina: paginacionPagos.INICIAL };

    function filtrarPagos() {
        const filas = filasPagos();
        const busqueda = normalizar(buscarPago.value);
        const estado = filtroPagos.value;

        const coincidencias = filas.filter(fila => {
            const coincideEstado = estado === "todos" || fila.dataset.estado === estado;
            return coincideEstado && normalizar(fila.textContent).includes(busqueda);
        });

        const respuesta = paginacionPagos.paginarLista(coincidencias, paginadoPagos);
        paginadoPagos.pagina = respuesta.pagina;

        Vanabby.filtrarFilas(filas, fila => respuesta.datos.includes(fila));

        $("contador-pagos").textContent = respuesta.total
            ? `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} transacciones`
            : "Mostrando 0 de 0 transacciones";

        $("sin-pagos").hidden = respuesta.total !== 0;

        paginacionPagos.pintarPaginador($("paginador-pagos"), respuesta, numero => {
            paginadoPagos.pagina = numero;
            filtrarPagos();
        });
    }

    function filtrarPagosDesdeInicio() {
        paginadoPagos.pagina = 1;
        filtrarPagos();
    }

    buscarPago.addEventListener("input", filtrarPagosDesdeInicio);
    filtroPagos.addEventListener("change", filtrarPagosDesdeInicio);

    $("por-pagina-pagos").addEventListener("change", e => {
        paginadoPagos.porPagina = paginacionPagos.porPaginaValido(e.target.value);
        filtrarPagosDesdeInicio();
    });

    // ===== Resumen de la compra: líneas, ofertas y promociones =====

    const MESES = Vanabby.meses.map((mes) => mes.toLowerCase());

    let ventasBD = [];
    let ventaActual = null;
    let TOTAL_C = 0;
    let TOTAL_A_PAGAR = 0;
    let CLIENTE_PEDIDO = "";
    let PEDIDO_TEXTO = "";

    function folioVenta(v) {
        return "#PB-" + String(v.pedidoId ?? v.ventaId).padStart(4, "0");
    }

    function pintarResumen() {
        TOTAL_A_PAGAR = Number(ventaActual?.saldo ?? 0);
        TOTAL_C = D.aCentavos(TOTAL_A_PAGAR);

        CLIENTE_PEDIDO = ventaActual?.cliente ?? "Sin pedido seleccionado";
        PEDIDO_TEXTO = ventaActual ? folioVenta(ventaActual) : "Sin pedido";

        document.querySelector("#vista-nuevo .badge").textContent =
            PEDIDO_TEXTO;

        document.querySelector('#vista-nuevo [aria-label="Cliente del pedido"] strong').textContent =
            CLIENTE_PEDIDO;

        $("lineas-resumen").replaceChildren();

        $("desglose-resumen").innerHTML = `
            <div><dt>Total de la venta</dt><dd>${moneda(Number(ventaActual?.total ?? 0))}</dd></div>
            <div><dt>Pagado</dt><dd>${moneda(Number(ventaActual?.pagado ?? 0))}</dd></div>
        `;

        $("total-pagar").textContent =
            `Total a pagar: ${moneda(TOTAL_A_PAGAR)} MXN`;

        $("promos-aplicadas").textContent =
            "Importes registrados en PostgreSQL.";

        formularioPago.querySelector('[type="submit"]').disabled =
            !ventaActual;
    }

    function seleccionarVenta(id) {
        ventaActual = ventasBD.find(v =>
            v.ventaId === Number(id) &&
            [1, 2].includes(v.estadoVentaId) &&
            Number(v.saldo) > 0
        ) ?? null;

        const parcial = ventaActual?.estadoVentaId === 2;

        formularioPago.querySelectorAll('input[name="tipo-pago"]').forEach(opcion => {
            opcion.disabled = parcial && opcion.value !== "total";

            if (parcial)
                opcion.checked = opcion.value === "total";
        });

        pintarResumen();

        if (parcial)
            $("promos-aplicadas").textContent =
                "Esta venta tiene un anticipo registrado. Solo se cobrará el saldo pendiente.";

        actualizarAnticipo();
    }

    function prepararNuevo(id) {
        const pendientes = ventasBD.filter(v =>
            [1, 2].includes(v.estadoVentaId) && Number(v.saldo) > 0
        );

        if (!pendientes.length) {
            Vanabby.toast("No hay ventas con saldo pendiente.", "error");
            return false;
        }

        formularioPago.reset();

        $("venta-pendiente").replaceChildren(
            ...pendientes.map(v => new Option(
                `${folioVenta(v)} · ${v.cliente} · ${moneda(v.saldo)}`,
                v.ventaId
            ))
        );

        $("venta-pendiente").value = pendientes.some(v => v.ventaId === Number(id))
            ? String(id)
            : String(pendientes[0].ventaId);

        seleccionarVenta($("venta-pendiente").value);
        return true;
    }

    $("venta-pendiente").addEventListener("change", e =>
        seleccionarVenta(e.target.value)
    );

    // ===== Método de pago =====

    const valor = (id) => $(id).value.trim();
    const MAX_DIGITOS_REFERENCIA = 18;
    const MAX_MONTO_TRANSFERIDO = 99999.99;
    const ERROR_LIMITE_REFERENCIA = "Límite máximo alcanzado: 18 dígitos.";
    const ERROR_LIMITE_MONTO = "Máximo 5 cifras enteras (hasta $99,999.99).";

    function mostrarErrorTransferencia(inputId, errorId, mensaje, grupoId = null) {
        const input = $(inputId);
        const error = $(errorId);
        const invalido = Boolean(mensaje);

        input.classList.toggle("input-invalid", invalido);
        error.textContent = mensaje;

        if (grupoId) $(grupoId).classList.toggle("input-invalid", invalido);

        return mensaje;
    }

    function validarReferenciaTransferencia(inputId, errorId) {
        const input = $(inputId);
        const referencia = input.value;
        let mensaje = "";

        if (input.dataset.transferLimitExceeded === "true") {
            mensaje = ERROR_LIMITE_REFERENCIA;
        } else if (!referencia) {
            mensaje = "La referencia de transferencia es obligatoria.";
        } else if (referencia.length !== 16 && referencia.length !== 18) {
            mensaje = `Debe contener 16 dígitos (tarjeta) o 18 dígitos (CLABE). Actual: ${referencia.length}.`;
        }

        return mostrarErrorTransferencia(inputId, errorId, mensaje);
    }

    function normalizarReferencia(input) {
        const digitos = input.value.replace(/\D/g, "");
        const excedido = digitos.length > MAX_DIGITOS_REFERENCIA;
        input.value = digitos.slice(0, MAX_DIGITOS_REFERENCIA);
        return excedido;
    }

    function configurarReferenciaTransferencia(inputId, errorId) {
        const input = $(inputId);

        input.addEventListener("keydown", (evento) => {
            if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.key.length !== 1) return;

            if (!/^\d$/.test(evento.key)) {
                evento.preventDefault();
                return;
            }

            const inicio = input.selectionStart ?? input.value.length;
            const fin = input.selectionEnd ?? inicio;
            const propuesta = input.value.slice(0, inicio) + evento.key + input.value.slice(fin);

            if (propuesta.length > MAX_DIGITOS_REFERENCIA) {
                evento.preventDefault();
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_REFERENCIA);
            }
        });

        input.addEventListener("input", () => {
            delete input.dataset.transferLimitExceeded;
            const excedido = normalizarReferencia(input);

            if (excedido) {
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_REFERENCIA);
            } else {
                validarReferenciaTransferencia(inputId, errorId);
            }
        });

        input.addEventListener("paste", (evento) => {
            evento.preventDefault();
            const pegado = evento.clipboardData?.getData("text") ?? "";
            const inicio = input.selectionStart ?? input.value.length;
            const fin = input.selectionEnd ?? inicio;
            const antes = input.value.slice(0, inicio).replace(/\D/g, "");
            const despues = input.value.slice(fin).replace(/\D/g, "");
            const digitosPegados = pegado.replace(/\D/g, "");
            const disponibles = Math.max(0, MAX_DIGITOS_REFERENCIA - antes.length - despues.length);
            const insertados = digitosPegados.slice(0, disponibles);

            input.value = antes + insertados + despues;
            const cursor = antes.length + insertados.length;
            input.setSelectionRange(cursor, cursor);

            if (digitosPegados.length > disponibles) {
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_REFERENCIA);
            } else {
                delete input.dataset.transferLimitExceeded;
                validarReferenciaTransferencia(inputId, errorId);
            }
        });
    }

    function normalizarMontoTransferencia(valorCrudo) {
        let enteros = "";
        let decimales = "";
        let punto = false;
        let excedido = false;

        for (const caracter of String(valorCrudo)) {
            if (/^\d$/.test(caracter)) {
                if (!punto) {
                    if (enteros.length < 5) enteros += caracter;
                    else excedido = true;
                } else if (decimales.length < 2) {
                    decimales += caracter;
                } else {
                    excedido = true;
                }
            } else if (caracter === "." && !punto) {
                punto = true;
            }
        }

        if (punto && !enteros) enteros = "0";

        return {
            valor: punto ? `${enteros}.${decimales}` : enteros,
            excedido,
        };
    }

    function validarMontoTransferencia(inputId, errorId, grupoId) {
        const input = $(inputId);
        const monto = input.value.trim();
        let mensaje = "";

        if (input.dataset.transferLimitExceeded === "true") {
            mensaje = ERROR_LIMITE_MONTO;
        } else if (!monto) {
            mensaje = "El monto transferido es obligatorio.";
        } else if (!/^\d+(?:\.\d{0,2})?$/.test(monto)) {
            mensaje = "Ingresa un monto válido.";
        } else if (Number(monto) <= 0) {
            mensaje = "El monto debe ser mayor a $0.00.";
        } else if (Number(monto) > MAX_MONTO_TRANSFERIDO) {
            mensaje = ERROR_LIMITE_MONTO;
        }

        return mostrarErrorTransferencia(inputId, errorId, mensaje, grupoId);
    }

    function configurarMontoTransferencia(inputId, errorId, grupoId) {
        const input = $(inputId);

        input.addEventListener("keydown", (evento) => {
            if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.key.length !== 1) return;

            if (!/^[\d.]$/.test(evento.key)) {
                evento.preventDefault();
                return;
            }

            const inicio = input.selectionStart ?? input.value.length;
            const fin = input.selectionEnd ?? inicio;
            const base = input.value.slice(0, inicio) + input.value.slice(fin);

            if (evento.key === "." && base.includes(".")) {
                evento.preventDefault();
                return;
            }

            const propuesta = input.value.slice(0, inicio) + evento.key + input.value.slice(fin);

            if (normalizarMontoTransferencia(propuesta).excedido) {
                evento.preventDefault();
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_MONTO, grupoId);
            }
        });

        input.addEventListener("input", () => {
            delete input.dataset.transferLimitExceeded;
            const normalizado = normalizarMontoTransferencia(input.value);
            input.value = normalizado.valor;

            if (normalizado.excedido) {
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_MONTO, grupoId);
            } else {
                validarMontoTransferencia(inputId, errorId, grupoId);
            }
        });

        input.addEventListener("paste", (evento) => {
            const pegado = evento.clipboardData?.getData("text") ?? "";
            const inicio = input.selectionStart ?? input.value.length;
            const fin = input.selectionEnd ?? inicio;
            const propuesta = input.value.slice(0, inicio) + pegado + input.value.slice(fin);
            const puntos = propuesta.match(/\./g) ?? [];

            if (!/^[\d.]*$/.test(propuesta) || puntos.length > 1) {
                evento.preventDefault();
                return;
            }

            evento.preventDefault();
            const normalizado = normalizarMontoTransferencia(propuesta);
            const prefijo = normalizarMontoTransferencia(input.value.slice(0, inicio) + pegado).valor;
            input.value = normalizado.valor;
            const cursor = Math.min(prefijo.length, input.value.length);
            input.setSelectionRange(cursor, cursor);

            if (normalizado.excedido) {
                input.dataset.transferLimitExceeded = "true";
                mostrarErrorTransferencia(inputId, errorId, ERROR_LIMITE_MONTO, grupoId);
            } else {
                delete input.dataset.transferLimitExceeded;
                validarMontoTransferencia(inputId, errorId, grupoId);
            }
        });
    }

    function limpiarErroresTransferencia(campos = [
        ["referencia-transferencia", "error-referencia-transferencia"],
        ["monto-transferido", "error-monto-transferido", "grupo-monto-transferido"],
        ["liquidar-referencia", "error-liquidar-referencia"],
        ["liquidar-transferido", "error-liquidar-transferido", "grupo-liquidar-transferido"],
    ]) {
        campos.forEach(([inputId, errorId, grupoId]) => {
            delete $(inputId).dataset.transferLimitExceeded;
            mostrarErrorTransferencia(inputId, errorId, "", grupoId);
        });
    }

    function montoTransferidoParaCalculo(inputId) {
        const monto = valor(inputId);
        return monto.endsWith(".") ? monto.slice(0, -1) : monto;
    }

    configurarReferenciaTransferencia("referencia-transferencia", "error-referencia-transferencia");
    configurarReferenciaTransferencia("liquidar-referencia", "error-liquidar-referencia");
    configurarMontoTransferencia("monto-transferido", "error-monto-transferido", "grupo-monto-transferido");
    configurarMontoTransferencia("liquidar-transferido", "error-liquidar-transferido", "grupo-liquidar-transferido");

    const tipoPago = () => document.querySelector('input[name="tipo-pago"]:checked')?.value ?? "total";

    // Monto que se cobra ahora, en centavos (en un pago contra entrega no se cobra nada todavía).
    function montoACobrarC() {
        if (tipoPago() === "entrega") return 0;
        if (tipoPago() === "anticipo") return D.leerMonto(valor("monto-anticipo"), { campo: "El anticipo" }).centavos;

        return TOTAL_C;
    }

    // Cobro del método elegido sobre lo que se cobra ahora: efectivo (con cambio) o transferencia (sin cambio).
    function cobroActual() {
        const metodo = metodoSeleccionado()?.value;
        const aplicarC = montoACobrarC();

        if (metodo === "efectivo") return { metodo, ...D.resolverCobro("efectivo", aplicarC, valor("efectivo-recibido")) };
        if (metodo === "transferencia") return { metodo, ...D.resolverCobro("transferencia", aplicarC, montoTransferidoParaCalculo("monto-transferido")) };

        return { metodo, ...D.resolverCobro("electronico", aplicarC) };
    }

    // El cambio solo existe en efectivo; en transferencia nunca se muestra.
    function actualizarCambio() {
        const aviso = $("cambio-efectivo");
        const r = D.resolverCobro("efectivo", montoACobrarC(), valor("efectivo-recibido"));

        aviso.classList.toggle("aviso-cobro--error", Boolean(r.incompleto));
        aviso.classList.toggle("aviso-cobro--info", !r.incompleto);

        if (r.incompleto) {
            aviso.innerHTML = `<i class="bi bi-exclamation-triangle me-1" aria-hidden="true"></i>Faltan <strong>${moneda(D.deCentavos(r.faltaC))}</strong> para cubrir el monto.`;
        } else {
            aviso.innerHTML = `<i class="bi bi-cash-coin me-1" aria-hidden="true"></i>Cambio a devolver: <strong id="valor-cambio">${moneda(D.deCentavos(r.cambioC ?? 0))}</strong>`;
        }
    }

    function actualizarAvisoTransferencia() {
        const errorReferencia = validarReferenciaTransferencia("referencia-transferencia", "error-referencia-transferencia");
        const errorMonto = validarMontoTransferencia("monto-transferido", "error-monto-transferido", "grupo-monto-transferido");
        return errorReferencia || errorMonto;
    }

    function actualizarMetodoPago() {
        const seleccionado = metodoSeleccionado()?.value;

        document.querySelectorAll("[data-campos-metodo]").forEach((grupo) => {
            grupo.classList.toggle("d-none", grupo.dataset.camposMetodo !== seleccionado || tipoPago() === "entrega" || seleccionado === "tarjeta");
        });

        actualizarCambio();

        if (seleccionado === "transferencia" && tipoPago() !== "entrega") {
            actualizarAvisoTransferencia();
        } else {
            limpiarErroresTransferencia([
                ["referencia-transferencia", "error-referencia-transferencia"],
                ["monto-transferido", "error-monto-transferido", "grupo-monto-transferido"],
            ]);
        }
    }

    document.querySelectorAll('input[name="metodo-pago"]').forEach((opcion) => {
        opcion.addEventListener("change", actualizarMetodoPago);
    });
    $("efectivo-recibido").addEventListener("input", actualizarCambio);
    $("monto-transferido").addEventListener("input", actualizarAvisoTransferencia);

    // ===== Anticipo parcial: entre 30% y 90% del total, con saldo pendiente =====

    // Devuelve el mensaje del primer problema, o "" si el anticipo es válido.
    function validarAnticipo() {
        if (tipoPago() !== "anticipo") return "";

        if (!valor("monto-anticipo")) return "Indica el monto del anticipo.";

        const leido = D.leerMonto(valor("monto-anticipo"), { campo: "El anticipo" });

        if (leido.error) return leido.error;

        if (leido.centavos > 9999999) return ERROR_LIMITE_MONTO;

        return D.validarAnticipo(leido.centavos, TOTAL_C);
    }

    function actualizarAnticipo() {
        const { minC, maxC } = D.rangoAnticipo(TOTAL_C);
        const monto = D.leerMonto(valor("monto-anticipo"), { campo: "El anticipo" });
        const entrega = tipoPago() === "entrega";

        $("campo-anticipo").classList.toggle("d-none", tipoPago() !== "anticipo");
        $("ayuda-anticipo").textContent = monto.centavos > 0 && !validarAnticipo()
            ? `Saldo pendiente: ${moneda(D.deCentavos(TOTAL_C - monto.centavos))}.`
            : `Debe estar entre ${moneda(D.deCentavos(minC))} y ${moneda(D.deCentavos(maxC))}.`;

        // En un pago contra entrega no se elige método: se elige al cobrar el saldo.
        formularioPago.querySelector('input[name="metodo-pago"]')?.closest("fieldset")?.classList.toggle("d-none", entrega);
        actualizarMetodoPago();
    }

    document.querySelectorAll('input[name="tipo-pago"]').forEach((opcion) => {
        opcion.addEventListener("change", actualizarAnticipo);
    });
    $("monto-anticipo").addEventListener("input", actualizarAnticipo);

    // Devuelve el mensaje del primer problema, o "" si todo está bien.
    function validarPago(metodo) {
        const errorAnticipo = validarAnticipo();

        if (errorAnticipo) return errorAnticipo;

        if (tipoPago() === "entrega") return "";

        if (montoACobrarC() > 9999999) return ERROR_LIMITE_MONTO;

        if (metodo === "tarjeta") {
            return "";
        } else if (metodo === "efectivo") {
            return cobroActual().error;
        } else if (metodo === "transferencia") {
            const errorCampos = actualizarAvisoTransferencia();

            if (errorCampos) return errorCampos;

            // Transferencia incompleta: no se registra el pago ni se avanza.
            const cobro = cobroActual();

            if (cobro.error) {
                mostrarErrorTransferencia(
                    "monto-transferido",
                    "error-monto-transferido",
                    cobro.error,
                    "grupo-monto-transferido"
                );
            }

            return cobro.error;
        } else {
            return "Selecciona un método de pago.";
        }

        return "";
    }

    function textoFechaHora(fecha = new Date()) {
        const hora = `${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;

        return `${String(fecha.getDate()).padStart(2, "0")} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}, ${hora}`;
    }

    const ETIQUETAS_ESTADO = { pagado: "● Pagado", pendiente: "● Pendiente", anticipo: "● Anticipo", cancelado: "● Cancelado" };

    const BOTON_LIQUIDAR = `
        <button class="btn btn-light btn-sm" type="button" data-liquidar
                data-bs-toggle="modal" data-bs-target="#modal-liquidar" aria-label="Liquidar saldo">
            <i class="bi bi-cash-coin" aria-hidden="true"></i>
        </button>`;

    // Muestra el saldo pendiente de la fila y el botón para liquidarlo (si lo hay).
    function pintarSaldo(fila) {
        const saldo = Number(fila.dataset.saldo) || 0;

        fila.children[5].querySelector("[data-saldo]")?.remove();
        fila.querySelector("[data-liquidar]")?.remove();

        if (saldo > 0 && fila.dataset.estado !== "cancelado") {
            fila.children[5].insertAdjacentHTML("beforeend", `<small class="saldo-pendiente" data-saldo>Saldo ${moneda(saldo)}</small>`);
            fila.children[6].querySelector("div")?.insertAdjacentHTML("afterbegin", BOTON_LIQUIDAR);
        }
    }

    function mostrarRecibo(fila) {
        pagoSeleccionado = fila;

        const estado = fila.dataset.estado;
        const pagado = Number(fila.dataset.pagado ?? 0);
        const saldo = Number(fila.dataset.saldo ?? 0);

        $("titulo-exito").textContent = "Detalle de pago y nota de revisión";

        document.querySelector("#vista-exito .text-center h2").textContent =
            estado === "pagado" ? "Venta pagada" :
            estado === "anticipo" ? "Anticipo registrado" :
            estado === "cancelado" ? "Venta cancelada" : "Venta pendiente";

        $("monto-recibo").textContent = `${moneda(pagado)} MXN`;

        $("estado-recibo").textContent = ETIQUETAS_ESTADO[estado];
        $("estado-recibo").className = `badge estado-${estado}`;

        $("saldo-recibo").hidden = saldo <= 0;
        $("saldo-recibo").textContent = `Saldo pendiente: ${moneda(saldo)}`;

        $("metodo-confirmado").textContent = fila.children[3].textContent;
        $("cliente-confirmado").textContent = fila.children[1].textContent;
        $("folio-confirmado").textContent = fila.children[0].textContent;

        document.querySelector("#vista-exito .card p.small strong").textContent =
            fila.children[0].textContent;
    }

    formularioPago.addEventListener("submit", async evento => {
        evento.preventDefault();

        if (!ventaActual)
            return Vanabby.toast("Selecciona un pedido.", "error");

        const metodo = metodoSeleccionado()?.value;
        const error = validarPago(metodo);

        if (error) return Vanabby.toast(error, "error");

        const tipo = tipoPago();
        const empleadoId = Vanabby.sesion.actual()?.empleadoId;

        if (!empleadoId)
            return Vanabby.toast("Inicia sesion con una cuenta real.", "error");

        const boton = formularioPago.querySelector('[type="submit"]');
        const ventaId = ventaActual.ventaId;

        boton.disabled = true;

        try {
            await Vanabby.api.post("/pagos", {
                ventaId,
                metodoPagoId: tipo === "entrega" ? null :
                    { efectivo: 1, tarjeta: 2, transferencia: 3 }[metodo],
                tipo: ventaActual.estadoVentaId === 2 ? "liquidar" : tipo,
                monto: D.deCentavos(montoACobrarC()),
                empleadoId
            });

            await cargarPagos();

            const fila = filasPagos().find(f =>
                Number(f.dataset.ventaId) === ventaId
            );

            if (fila) {
                mostrarRecibo(fila);
                Vanabby.cambiarVista("vista-pagos", "exito");
            }

            Vanabby.toast(
                tipo === "entrega"
                    ? "La venta permanece pendiente de cobro."
                    : "Pago registrado en PostgreSQL.",
                "ok"
            );

            formularioPago.reset();

        } catch (error) {
            Vanabby.toast(error.message, "error");
        } finally {
            boton.disabled = false;
        }
    });

    // ===== Liquidar el saldo (pago contra entrega o saldo de un anticipo) =====

    let filaPorLiquidar = null;

    const saldoDeFila = (fila) => D.aCentavos(Number(fila?.dataset.saldo) || 0);
    const tipoLiquidar = () => D.tipoMetodo($("metodo-liquidar").value);

    function cobroLiquidar() {
        const tipo = tipoLiquidar();
        const crudo = tipo === "efectivo" ? valor("liquidar-recibido") : montoTransferidoParaCalculo("liquidar-transferido");

        return D.resolverCobro(tipo, saldoDeFila(filaPorLiquidar), crudo);
    }

    // Efectivo: muestra el cambio. Transferencia: nunca hay cambio y, si falta dinero, avisa y bloquea.
    function actualizarLiquidar() {
        const tipo = tipoLiquidar();

        $("liquidar-efectivo").classList.toggle("d-none", tipo !== "efectivo");
        $("liquidar-transferencia").classList.toggle("d-none", tipo !== "transferencia");

        const r = filaPorLiquidar ? cobroLiquidar() : {};

        if (tipo === "efectivo") {
            const cambio = $("liquidar-cambio");

            cambio.classList.toggle("aviso-cobro--error", Boolean(r.incompleto));
            cambio.classList.toggle("aviso-cobro--info", !r.incompleto);
            cambio.innerHTML = r.incompleto
                ? `<i class="bi bi-exclamation-triangle me-1" aria-hidden="true"></i>Faltan <strong>${moneda(D.deCentavos(r.faltaC))}</strong> para liquidar el saldo.`
                : `<i class="bi bi-cash-coin me-1" aria-hidden="true"></i>Cambio a devolver: <strong id="liquidar-valor-cambio">${moneda(D.deCentavos(r.cambioC ?? 0))}</strong>`;
        } else if (tipo === "transferencia") {
            validarReferenciaTransferencia("liquidar-referencia", "error-liquidar-referencia");
            validarMontoTransferencia("liquidar-transferido", "error-liquidar-transferido", "grupo-liquidar-transferido");
        } else {
            limpiarErroresTransferencia([
                ["liquidar-referencia", "error-liquidar-referencia"],
                ["liquidar-transferido", "error-liquidar-transferido", "grupo-liquidar-transferido"],
            ]);
        }
    }

    $("modal-liquidar").addEventListener("show.bs.modal", (evento) => {
        filaPorLiquidar = evento.relatedTarget?.closest(".fila-pago") ?? filaPorLiquidar;

        if (!filaPorLiquidar) return;

        $("texto-liquidar").textContent =
            `${filaPorLiquidar.children[0].textContent} · ${filaPorLiquidar.children[1].textContent}: saldo pendiente de ${moneda(Number(filaPorLiquidar.dataset.saldo))}.`;

        ["liquidar-recibido", "liquidar-transferido", "liquidar-referencia"].forEach((id) => { $(id).value = ""; });
        actualizarLiquidar();
    });

    $("metodo-liquidar").addEventListener("change", actualizarLiquidar);
    $("liquidar-recibido").addEventListener("input", actualizarLiquidar);
    $("liquidar-referencia").addEventListener("input", actualizarLiquidar);
    $("liquidar-transferido").addEventListener("input", actualizarLiquidar);

    $("confirmar-liquidar").addEventListener("click", async () => {
        const fila = filaPorLiquidar;
        const saldo = Number(fila?.dataset.saldo) || 0;

        if (!fila || saldo <= 0) return Vanabby.toast("Este pago no tiene saldo pendiente.", "error");

        if (saldo > MAX_MONTO_TRANSFERIDO) return Vanabby.toast(ERROR_LIMITE_MONTO, "error");

        const metodo = $("metodo-liquidar").value;
        const tipo = tipoLiquidar();

        if (tipo === "transferencia") {
            const errorReferencia = validarReferenciaTransferencia("liquidar-referencia", "error-liquidar-referencia");
            const errorMonto = validarMontoTransferencia(
                "liquidar-transferido",
                "error-liquidar-transferido",
                "grupo-liquidar-transferido"
            );

            if (errorReferencia || errorMonto) return Vanabby.toast(errorReferencia || errorMonto, "error");
        }

        // Si el dinero no alcanza (efectivo o transferencia incompleta) no se liquida ni se puede entregar el pedido.
        const cobro = cobroLiquidar();

        if (cobro.error) {
            if (tipo === "transferencia") {
                mostrarErrorTransferencia(
                    "liquidar-transferido",
                    "error-liquidar-transferido",
                    cobro.error,
                    "grupo-liquidar-transferido"
                );
            }

            return Vanabby.toast(cobro.error, "error");
        }

        const etiqueta = fila.children[5].querySelector(".badge");
        const estado = "pagado";

        try {
            await Vanabby.api.post("/pagos", {
                ventaId: Number(fila.dataset.ventaId),
                metodoPagoId: { efectivo: 1, tarjeta: 2, transferencia: 3 }[tipo],
                tipo: "liquidar",
                monto: saldo,
                empleadoId: Vanabby.sesion.actual()?.empleadoId
            });
        } catch (error) {
            return Vanabby.toast(error.message, "error");
        }

        fila.dataset.saldo = "0";
        fila.dataset.pagado = fila.dataset.total;
        fila.dataset.estado = estado;
        if (cobro.cambioC) fila.dataset.cambio = D.deCentavos(cobro.cambioC);
        else delete fila.dataset.cambio;
        // Contra entrega: el método es el de la liquidación. Con anticipo: "método del anticipo + método del saldo".
        const metodoPrevio = fila.children[3].textContent.trim();

        fila.children[3].textContent = metodoPrevio === "Contra entrega" ? metodo : `${metodoPrevio} + ${metodo}`;
        fila.children[4].textContent = `${moneda(Number(fila.dataset.total))} MXN`;
        etiqueta.textContent = ETIQUETAS_ESTADO[estado];
        etiqueta.className = `badge estado-${estado}`;
        pintarSaldo(fila);

        Vanabby.auditar("Liquidar saldo", {
            modulo: "Pagos",
            registro: fila.children[0].textContent.trim(),
            antes: `Saldo ${moneda(saldo)}`,
            despues: `Liquidada con ${metodo}${cobro.cambioC ? ` · cambio ${moneda(D.deCentavos(cobro.cambioC))}` : ""}`
        });
        Vanabby.toast(
            `Saldo de ${moneda(saldo)} registrado: la venta quedó liquidada.${cobro.cambioC ? ` Cambio: ${moneda(D.deCentavos(cobro.cambioC))}.` : ""}`,
            "ok"
        );
        Vanabby.cerrarModalBootstrap($("modal-liquidar"));
        await cargarPagos();
    });

    // ===== Nota de revisión (ticket): muestra los datos de la fila elegida =====

    document.addEventListener("click", (evento) => {
        const fila = evento.target.closest(".fila-pago");

        if (fila && evento.target.closest("button")) pagoSeleccionado = fila;
    });

    const dineroDeFila = (fila) => Number(fila.children[4].textContent.replace(/[^\d.]/g, "")) || 0;
    const listaDe = (texto) => { try { return JSON.parse(texto ?? ""); } catch { return null; } };

    // Todos los números de la nota de una fila (las filas de ejemplo no traen líneas: se muestra una sola).
    function datosNota(fila) {
        const total = Number(fila.dataset.total) || dineroDeFila(fila);
        const descuento = Number(fila.dataset.descuento) || 0;
        const anticipo = Number(fila.dataset.anticipo) || 0;
        const saldo = Number(fila.dataset.saldo) || 0;
        const lineas = listaDe(fila.dataset.lineas) ?? [[`Pedido de ${fila.children[1].textContent}`, total + descuento]];

        return {
            folio: fila.children[0].textContent.trim(),
            fecha: fila.children[2].textContent.trim(),
            cliente: fila.children[1].textContent.trim(),
            lineas, subtotal: Number(fila.dataset.subtotal) || total + descuento, descuento, total, anticipo, saldo,
            pagado: Number(fila.dataset.pagado ?? 0),
            metodo: fila.children[3].textContent.trim(),
            cambio: Number(fila.dataset.cambio) || 0
        };
    }

    $("modal-ticket").addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest(".fila-pago") ?? pagoSeleccionado;

        if (!fila) return;

        pagoSeleccionado = fila;

        const n = datosNota(fila);
        const ticket = document.querySelector("#modal-ticket .ticket");
        const fila2 = (etiqueta, importe, clase = "") => `<div${clase ? ` class="${clase}"` : ""}><dt>${etiqueta}</dt><dd>${importe}</dd></div>`;

        ticket.querySelector("header p:last-child").textContent = n.folio;
        $("ticket-cliente").textContent = n.cliente;

        $("ticket-lineas").innerHTML = n.lineas
            .map(([texto, importe]) => fila2(Vanabby.escapar(texto), moneda(importe))).join("");

        const totales = [];

        if (n.descuento > 0) {
            totales.push(fila2("Subtotal", moneda(n.subtotal)), fila2("Descuento (promociones)", `-${moneda(n.descuento)}`));
        }

        totales.push(fila2("Total", `${moneda(n.total)} MXN`, "fw-bold"));
        totales.push(fila2("Método de pago", Vanabby.escapar(n.metodo), "metodo-ticket-fila"));

        // Si hubo anticipo, el ticket muestra lo pagado y el saldo.
        if (n.anticipo > 0) {
            totales.push(fila2("Anticipo pagado", moneda(n.anticipo)));

            if (n.saldo > 0) {
                totales.push(fila2("Saldo pendiente", moneda(n.saldo)));
            } else {
                totales.push(fila2("Liquidación", moneda(n.total - n.anticipo)), fila2("Saldo pendiente", moneda(0)));
            }
        } else if (n.saldo > 0) {
            totales.push(fila2("Saldo pendiente", moneda(n.saldo)));
        }

        if (n.cambio > 0) totales.push(fila2("Cambio entregado", moneda(n.cambio)));

        $("ticket-totales").innerHTML = totales.join("");
    });

    $("imprimir-ticket").addEventListener("click", () => {
        Vanabby.toast("Enviando el ticket a la impresora…");
        window.print();
    });

    $("imprimir-ticket-z").addEventListener("click", () => {
        Vanabby.toast("Enviando el ticket Z a la impresora…");
        window.print();
    });

    // ===== Descargar ticket (nota de revisión en archivo de texto) =====

    function descargarTicket() {
        const fila = pagoSeleccionado ?? filasPagos()[0];

        if (!fila) return Vanabby.toast("No hay pagos para descargar.", "error");

        const n = datosNota(fila);
        const texto = D.ticketTexto({
            folio: n.folio.replace("#", ""),
            fecha: n.fecha,
            cliente: n.cliente,
            lineas: n.lineas.map(([t, importe]) => `${t}  ${moneda(importe)}`),
            subtotal: n.subtotal, descuento: n.descuento, total: n.total, anticipo: n.anticipo,
            pagado: n.pagado, saldo: n.saldo, metodo: n.metodo, cambio: n.cambio
        });

        Vanabby.descargarTexto(`ticket-${n.folio.replace("#", "")}.txt`, texto, "text/plain");
        Vanabby.toast(`Ticket ${n.folio} descargado.`, "ok");
    }

    $("descargar-ticket").addEventListener("click", descargarTicket);
    $("descargar-ticket-modal").addEventListener("click", descargarTicket);

    // ===== Exportar el historial =====

    // "20 oct 2026, 14:30" → Date (o null si no se puede leer)
    function fechaDeTexto(texto) {
        const [, dia, mes, anio] = texto.match(/(\d{1,2})\s+([a-záéíóú]{3})\w*\s+(\d{4})/i) ?? [];
        const indice = MESES.indexOf((mes ?? "").toLowerCase());

        return indice < 0 ? null : new Date(Number(anio), indice, Number(dia));
    }

    $("confirmar-exportar").addEventListener("click", () => {
        const desde = Vanabby.fechaDesdeISO($("exportar-desde").value);
        const hasta = Vanabby.fechaDesdeISO($("exportar-hasta").value);

        if (!desde || !hasta) return Vanabby.toast("Indica el periodo del reporte.", "error");
        if (desde > hasta) return Vanabby.toast('La fecha "Desde" no puede ser posterior a "Hasta".', "error");

        // Columnas según los datos marcados: [etiqueta, índice de celda]
        const [cliente, historial, , monto, fecha, indicadores, metodo] =
            [...document.querySelectorAll("#modal-exportar fieldset:last-of-type input[type=checkbox]")].map((c) => c.checked);

        const columnas = [["Folio", 0]];

        if (cliente) columnas.push(["Cliente", 1]);
        if (fecha) columnas.push(["Fecha y hora", 2]);
        if (metodo) columnas.push(["Método de pago", 3]);
        if (monto) columnas.push(["Monto", 4]);
        if (historial) columnas.push(["Estado", 5]);

        const filas = filasPagos().filter((fila) => {
            const dia = fechaDeTexto(fila.children[2].textContent);

            return dia && dia >= desde && dia <= hasta;
        });

        if (!filas.length) return Vanabby.toast("No hay pagos en ese periodo.", "error");

        const datos = filas.map((fila) => columnas.map(([, i]) => fila.children[i].textContent.replace(/●/g, "").trim()));

        if (indicadores) {
            const pagado = filas.filter((f) => f.dataset.estado === "pagado").reduce((suma, f) => suma + dineroDeFila(f), 0);
            const total = filas.reduce((suma, f) => suma + dineroDeFila(f), 0);

            datos.push([], ["Total de transacciones", filas.length], ["Monto total", moneda(total)], ["Monto pagado", moneda(pagado)]);
        }

        const formato = document.querySelector('input[name="formato-exportacion"]:checked')?.value ?? "csv";
        const nombre = `pagos-${Vanabby.fechaISO(desde)}_${Vanabby.fechaISO(hasta)}`;
        const encabezado = columnas.map(([etiqueta]) => etiqueta);

        if (formato === "pdf") {
            Vanabby.toast('Elige "Guardar como PDF" en la ventana de impresión.');
            window.print();
        } else if (formato === "xlsx") {
            // Tabla HTML con extensión .xls: Excel la abre sin librerías externas.
            const celda = (t, tag = "td") => `<${tag}>${Vanabby.escapar(t)}</${tag}>`;
            const html = `<table><tr>${encabezado.map((t) => celda(t, "th")).join("")}</tr>${datos.map((f) => `<tr>${f.map((t) => celda(t)).join("")}</tr>`).join("")}</table>`;

            Vanabby.descargarTexto(`${nombre}.xls`, html, "application/vnd.ms-excel");
        } else {
            Vanabby.descargarTexto(`${nombre}.csv`, Vanabby.aCSV([encabezado, ...datos]), "text/csv");
        }

        Vanabby.cerrarModalBootstrap($("modal-exportar"));
        Vanabby.toast(`Reporte exportado: ${filas.length} transacciones.`, "ok");
    });

    // ===== Corte diario persistente =====

    let resumenCaja = null;
    let estadoCorte = null;
    let fechaCargada = null;
    let cerrando = false;

    const mxn = n => moneda(Number(n)) + " MXN";

    function corteActual() {
        const ultimo = estadoCorte?.ultimo;
        return ultimo?.fecha === estadoCorte?.fecha ? ultimo : null;
    }

    function leerCaja(id) {
        const v = $(id).value.trim();
        if (!v) return null;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 ? n : null;
    }

    function fondoElegido() {
        const valor = document.querySelector(
            'input[name="fondo-manana"]:checked'
        )?.value;

        $("campo-fondo-otro").classList.toggle(
            "d-none", valor !== "otro"
        );

        if (!valor) return null;

        return valor === "otro"
            ? leerCaja("fondo-otro-monto")
            : Number(valor);
    }

    function actualizarConciliacion() {
        const corte = corteActual();
        const datos = corte || resumenCaja;
        const inicial = corte?.fondoInicial ?? leerCaja("fondo-apertura");
        const conteo = corte?.conteoReal ?? leerCaja("conteo-real");
        const fondo = corte?.fondoSiguiente ?? fondoElegido();
        const contado = leerCaja("fondo-contado");

        const esperado = datos && inicial !== null
            ? D.redondear(Number(inicial) + Number(datos.efectivo))
            : null;

        const diferencia = esperado !== null && conteo !== null
            ? D.redondear(conteo - esperado) : null;

        const retiro = conteo !== null && fondo !== null && fondo <= conteo
            ? D.redondear(conteo - fondo) : null;

        $("efectivo-esperado").textContent =
            esperado === null ? "—" : mxn(esperado);

        $("diferencia-caja").textContent =
            diferencia === null ? "Sin conteo" : "Diferencia: " + mxn(diferencia);

        $("diferencia-caja").className =
            diferencia === 0 ? "badge estado-pagado" : "badge estado-pendiente";

        $("reporte-fondo-inicial").textContent =
            inicial === null ? "—" : mxn(inicial);

        $("retiro-caja").textContent = retiro === null ? "—" : mxn(retiro);

        $("reporte-fondo-manana").textContent =
            fondo === null ? "—" : mxn(fondo);

        const coincide = fondo !== null && contado !== null &&
            D.aCentavos(fondo) === D.aCentavos(contado);

        $("estado-fondo").textContent =
            corte || coincide ? "Fondo verificado" : "Fondo sin verificar";
    }

    function pintarCorte() {
        const corte = corteActual();
        const datos = corte || resumenCaja;
        const editable = Boolean(resumenCaja && estadoCorte && !corte);

        if (estadoCorte && fechaCargada !== estadoCorte.fecha) {
            fechaCargada = estadoCorte.fecha;

            $("fondo-apertura").value = corte?.fondoInicial ??
                estadoCorte.ultimo?.fondoSiguiente ?? "";

            $("conteo-real").value = corte?.conteoReal ?? "";
        }

        document.querySelectorAll("[data-caja]").forEach(el => {
            el.textContent = datos ? mxn(datos[el.dataset.caja]) : "—";
        });

        document.querySelectorAll("[data-responsable-caja]").forEach(el => {
            el.textContent = corte?.responsable ??
                Vanabby.sesion.actual()?.nombre ?? "—";
        });

        document.querySelectorAll("[data-hora-caja]").forEach(el => {
            el.textContent = corte
                ? corte.cerradoEn.slice(11, 16)
                : new Date().toLocaleTimeString("es-MX", {
                    hour: "2-digit", minute: "2-digit"
                });
        });

        ["fondo-apertura", "conteo-real", "fondo-contado",
         "fondo-otro-monto"].forEach(id => {
            $(id).disabled = !editable;
        });

        document.querySelectorAll('input[name="fondo-manana"]')
            .forEach(el => el.disabled = !editable);

        $("cerrar-caja").disabled = !editable || cerrando;

        if (corte) {
            $("fondo-apertura").value = corte.fondoInicial;
            $("conteo-real").value = corte.conteoReal;
            $("fondo-contado").value = corte.fondoSiguiente;

            $("fondo-final").textContent = mxn(corte.fondoSiguiente);
            $("retiro-final").textContent = mxn(corte.retiro);
            $("diferencia-final").textContent = mxn(corte.diferencia);
            $("diferencia-final").className = Number(corte.diferencia) === 0 ? "badge estado-pagado" : "badge estado-cancelado";

            $("cerrar-caja").textContent = "Corte registrado";
        }

        actualizarConciliacion();
    }

    async function cerrarCaja() {
        if (cerrando || corteActual() || !estadoCorte) return;

        const datos = {
            fondoInicial: leerCaja("fondo-apertura"),
            conteoReal: leerCaja("conteo-real"),
            fondoSiguiente: fondoElegido(),
            fondoContado: leerCaja("fondo-contado")
        };

        if (Object.values(datos).some(v => v === null))
            return Vanabby.toast("Completa los importes del corte.", "error");

        if (D.aCentavos(datos.fondoSiguiente) !== D.aCentavos(datos.fondoContado))
            return Vanabby.toast("El fondo contado no coincide.", "error");

        if (datos.fondoSiguiente > datos.conteoReal)
            return Vanabby.toast("El fondo supera el efectivo contado.", "error");

        cerrando = true;
        $("cerrar-caja").disabled = true;

        try {
            estadoCorte = await Vanabby.api.post("/pagos/corte", datos);

            pintarCorte();

            Vanabby.cambiarVista("vista-pagos", "cerrada");
            Vanabby.toast("Corte registrado en PostgreSQL.", "ok");

        } catch (error) {
            Vanabby.toast(error.message, "error");
        } finally {
            cerrando = false;
            pintarCorte();
        }
    }

    ["fondo-apertura", "conteo-real", "fondo-contado",
     "fondo-otro-monto"].forEach(id => {
        $(id).addEventListener("input", actualizarConciliacion);
    });

    document.querySelectorAll('input[name="fondo-manana"]')
        .forEach(el => el.addEventListener("change", actualizarConciliacion));

    async function cargarResumenCaja() {
        try {
            resumenCaja = await Vanabby.api.get("/pagos/resumen");

            $("total-recibido").textContent = mxn(resumenCaja.recibido);
            $("total-pendiente").textContent = mxn(resumenCaja.pendiente);
            $("cantidad-pendientes").textContent =
                resumenCaja.pedidos + " pedidos";

        } catch (error) {
            resumenCaja = null;
            $("total-recibido").textContent = "—";
            $("total-pendiente").textContent = "—";
            $("cantidad-pendientes").textContent = "—";
            Vanabby.toast(error.message, "error");
        }

        try {
            estadoCorte = await Vanabby.api.get("/pagos/corte");
        } catch (error) {
            estadoCorte = null;
            Vanabby.toast(error.message, "error");
        }

        pintarCorte();
    }

    // Evitar envíos reales de formularios (el de pago se maneja arriba)

    Vanabby.bloquearEnvios(formularioPago);

    async function cargarPagos() {
        tablaPagos.replaceChildren();

        try {
            const pagos = await Vanabby.api.get("/pagos");
            await cargarResumenCaja();
            ventasBD = pagos;

            for (const pago of pagos) {
                const fila = plantillaFila.cloneNode(true);
                const celdas = fila.children;
                const estado = {
                    1: "pendiente",
                    2: "anticipo",
                    3: "pagado",
                    4: "cancelado"
                }[pago.estadoVentaId];

                fila.dataset.ventaId = pago.ventaId;
                fila.dataset.cliente = pago.cliente;
                fila.dataset.estado = estado;
                fila.dataset.total = pago.total;
                fila.dataset.pagado = pago.pagado;
                fila.dataset.saldo = estado === "cancelado" ? 0 : pago.saldo;

                if (estado === "anticipo")
                    fila.dataset.anticipo = pago.pagado;

                celdas[0].textContent =
                    "#PB-" + String(pago.pedidoId ?? pago.ventaId).padStart(4, "0");
                celdas[1].textContent = pago.cliente;
                celdas[2].textContent = textoFechaHora(new Date(pago.fecha));
                celdas[3].textContent = pago.metodo ?? "—";
                celdas[4].textContent = moneda(pago.pagado) + " MXN";

                const etiqueta = celdas[5].querySelector(".badge");
                etiqueta.textContent = ETIQUETAS_ESTADO[estado];
                etiqueta.className = "badge estado-" + estado;

                pintarSaldo(fila);
                tablaPagos.append(fila);
            }

            filtrarPagos();

        } catch (error) {
            filtrarPagos();
            Vanabby.toast(error.message, "error");
        }
    }

    // Inicialización

    pintarResumen();
    actualizarAnticipo();
    pintarCorte();
    cargarPagos();
})();

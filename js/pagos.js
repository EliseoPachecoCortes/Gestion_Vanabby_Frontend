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

        if (cierraCaja) {
            const error = validarCierre();

            if (error) return Vanabby.toast(error, "error");
        }

        Vanabby.cambiarVista("vista-pagos", boton.dataset.ir);

        if (boton.dataset.ir === "corte") pintarCorte();
        if (cierraCaja) anunciarCierreDeCaja();
    });

    // Búsqueda y filtros del historial

    function filtrarPagos() {
        const filas = filasPagos();
        const busqueda = normalizar(buscarPago.value);
        const estado = filtroPagos.value;

        const visibles = Vanabby.filtrarFilas(filas, (fila) => {
            const coincideEstado = estado === "todos" || fila.dataset.estado === estado;

            return coincideEstado && normalizar(fila.textContent).includes(busqueda);
        });

        $("contador-pagos").textContent = `Mostrando ${visibles} transacciones`;
        $("sin-pagos").hidden = visibles !== 0;
    }

    buscarPago.addEventListener("input", filtrarPagos);
    filtroPagos.addEventListener("change", filtrarPagos);

    // ===== Resumen de la compra: líneas, ofertas y promociones =====

    const MESES = Vanabby.meses.map((mes) => mes.toLowerCase());

    const lineasResumen = [...document.querySelectorAll("#lineas-resumen li")].map((li) => ({
        producto_id: Number(li.dataset.pid),
        cantidad: Number(li.dataset.cantidad),
        precio: Number(li.dataset.precio),
        texto: li.textContent.trim()
    }));
    const CALCULO = D.calcularTotales(lineasResumen);
    const TOTAL_C = CALCULO.totalC;
    const TOTAL_A_PAGAR = D.deCentavos(TOTAL_C);
    const CLIENTE_PEDIDO = document.querySelector('#vista-nuevo [aria-label="Cliente del pedido"] strong')?.textContent.trim() ?? "Cliente";
    const PEDIDO_TEXTO = document.querySelector("#vista-nuevo .badge")?.textContent.trim() ?? "";

    function pintarResumen() {
        const filas = [`<div><dt>Subtotal</dt><dd>${moneda(CALCULO.subtotal)}</dd></div>`];

        CALCULO.lineas.filter((l) => l.descuentoC > 0).forEach((l) => {
            filas.push(`<div><dt>Descuento · ${Vanabby.escapar(l.promocion)}</dt><dd>-${moneda(D.deCentavos(l.descuentoC))}</dd></div>`);
        });

        if (CALCULO.descPedidoC > 0) {
            filas.push(`<div><dt>Descuento · ${Vanabby.escapar(CALCULO.promocionPedido)}</dt><dd>-${moneda(D.deCentavos(CALCULO.descPedidoC))}</dd></div>`);
        }

        $("desglose-resumen").innerHTML = filas.join("");
        $("total-pagar").textContent = `Total a pagar: ${moneda(TOTAL_A_PAGAR)} MXN`;

        const promos = D.promocionesAplicadas(CALCULO);

        $("promos-aplicadas").textContent = promos.length
            ? `Promociones aplicadas: ${promos.join(", ")}.`
            : "No hay promociones aplicables a este pedido.";
    }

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
            grupo.classList.toggle("d-none", grupo.dataset.camposMetodo !== seleccionado || tipoPago() === "entrega");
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

        if (metodo === "tarjeta") {
            if (valor("numero-tarjeta").replace(/\D/g, "").length !== 16) return "El número de tarjeta debe tener 16 dígitos.";
            if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(valor("vencimiento"))) return "El vencimiento debe tener el formato MM/AA.";
            if (!/^\d{3,4}$/.test(valor("codigo-seguridad"))) return "El código de seguridad debe tener 3 o 4 dígitos.";
            if (!valor("titular")) return "Escribe el nombre del titular de la tarjeta.";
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

    function siguienteFolio() {
        const mayor = Math.max(0, ...filasPagos().map((fila) => Number(fila.children[0].textContent.replace(/\D/g, "")) || 0));

        return `#PB-${String(mayor + 1).padStart(4, "0")}`;
    }

    // Agrega el pago al historial (arriba, por ser el más reciente).

    const ETIQUETAS_ESTADO = { pagado: "● Pagado", pendiente: "● Pendiente", anticipo: "● Anticipo" };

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

        if (saldo > 0) {
            fila.children[5].insertAdjacentHTML("beforeend", `<small class="saldo-pendiente" data-saldo>Saldo ${moneda(saldo)}</small>`);
            fila.children[6].querySelector("div")?.insertAdjacentHTML("afterbegin", BOTON_LIQUIDAR);
        }
    }

    function registrarPago(metodoNombre, estado, montoC, cambioC) {
        if (!plantillaFila) return null;

        const fila = plantillaFila.cloneNode(true);
        const celdas = fila.children;
        const etiqueta = celdas[5].querySelector(".badge");
        const monto = D.deCentavos(montoC);

        fila.dataset.cliente = CLIENTE_PEDIDO;
        const saldo = D.deCentavos(TOTAL_C - montoC);

        fila.dataset.estado = estado;
        fila.dataset.total = TOTAL_A_PAGAR;
        fila.dataset.saldo = saldo;
        fila.dataset.subtotal = CALCULO.subtotal;
        fila.dataset.descuento = CALCULO.descuento;
        fila.dataset.lineas = JSON.stringify(CALCULO.lineas.map((l) => [l.texto, D.deCentavos(l.subtotalC)]));
        fila.dataset.promos = JSON.stringify(D.promocionesAplicadas(CALCULO));
        delete fila.dataset.anticipo;
        delete fila.dataset.cambio;
        if (saldo > 0 && montoC > 0) fila.dataset.anticipo = monto;
        if (cambioC) fila.dataset.cambio = D.deCentavos(cambioC);

        celdas[0].textContent = siguienteFolio();
        celdas[1].textContent = CLIENTE_PEDIDO;
        celdas[2].textContent = textoFechaHora();
        celdas[3].textContent = metodoNombre;
        celdas[4].textContent = `${moneda(monto)} MXN`;

        etiqueta.textContent = ETIQUETAS_ESTADO[estado];
        etiqueta.className = `badge estado-${estado}`;
        pintarSaldo(fila);

        tablaPagos.prepend(fila);
        pagoSeleccionado = fila;

        return fila;
    }

    // Confirmación del pago

    formularioPago.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const metodoClave = metodoSeleccionado()?.value;
        const error = validarPago(metodoClave);

        if (error) return Vanabby.toast(error, "error");

        const tipo = tipoPago();
        const esEntrega = tipo === "entrega";
        const esAnticipo = tipo === "anticipo";
        const metodo = esEntrega ? "Contra entrega" : NOMBRES_METODO[metodoClave];
        const montoC = montoACobrarC();
        const cobro = esEntrega ? { cambioC: null } : cobroActual();
        const cambioC = cobro.cambioC ?? null;
        const saldoC = TOTAL_C - montoC;

        // Contra entrega queda pendiente hasta cobrar el saldo; lo demás se registra como cobrado.
        const estado = esEntrega ? "pendiente" : esAnticipo ? "anticipo" : "pagado";
        const fila = registrarPago(metodo, estado, montoC, cambioC);
        const folio = fila?.children[0].textContent ?? "";

        // Pantalla de confirmación: monto cobrado, saldo y cambio.
        $("monto-recibo").textContent = `${moneda(D.deCentavos(montoC))} MXN`;
        $("estado-recibo").textContent = ETIQUETAS_ESTADO[estado];
        $("estado-recibo").className = `badge estado-${estado}`;

        const notas = [];

        if (saldoC > 0) notas.push(`${esEntrega ? "Pago contra entrega" : "Anticipo"} de un total de ${moneda(TOTAL_A_PAGAR)}. Saldo pendiente: ${moneda(D.deCentavos(saldoC))}.`);
        if (cambioC) notas.push(`Cambio devuelto: ${moneda(D.deCentavos(cambioC))}.`);

        $("saldo-recibo").hidden = notas.length === 0;
        $("saldo-recibo").textContent = notas.join(" ");

        Vanabby.auditar(esEntrega ? "Registrar pago contra entrega" : esAnticipo ? "Registrar anticipo" : "Registrar pago", {
            modulo: "Pagos",
            registro: `${folio} · ${PEDIDO_TEXTO}`.trim(),
            antes: "—",
            despues: `${moneda(D.deCentavos(montoC))} MXN · ${metodo}${saldoC > 0 ? ` · saldo ${moneda(D.deCentavos(saldoC))}` : ""}`
        });

        $("metodo-confirmado").textContent = metodo;
        $("cliente-confirmado").textContent = CLIENTE_PEDIDO;
        $("folio-confirmado").textContent = folio;

        document.querySelectorAll(".metodo-ticket").forEach((elemento) => {
            elemento.textContent = metodo;
        });

        filtrarPagos();
        Vanabby.cambiarVista("vista-pagos", "exito");

        if (esEntrega) {
            Vanabby.toast(`Pedido ${folio} registrado: se cobrarán ${moneda(TOTAL_A_PAGAR)} al entregar.`, "ok");
        } else if (metodoClave === "efectivo") {
            Vanabby.toast(`Pago registrado ${folio}. Cambio: ${moneda(D.deCentavos(cambioC ?? 0))}.`, "ok");
        } else if (metodoClave === "transferencia") {
            Vanabby.toast(`Transferencia registrada ${folio}.`, "ok");
        } else {
            Vanabby.toast(`Pago con tarjeta registrado ${folio}.`, "ok");
        }

        formularioPago.reset();
        limpiarErroresTransferencia();
        actualizarAnticipo();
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

    $("confirmar-liquidar").addEventListener("click", () => {
        const fila = filaPorLiquidar;
        const saldo = Number(fila?.dataset.saldo) || 0;

        if (!fila || saldo <= 0) return Vanabby.toast("Este pago no tiene saldo pendiente.", "error");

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

        fila.dataset.saldo = "0";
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
        filtrarPagos();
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
            pagado: D.deCentavos(D.aCentavos(total) - D.aCentavos(saldo)),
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

    // ===== Corte de caja =====

    // Efectivo que el sistema espera encontrar: fondo con el que abrió + ventas en efectivo + entradas - salidas (datos de ejemplo).
    const MOVIMIENTO_EFECTIVO = 15800 + 500 - 1200;
    const FONDO_ANTERIOR = Vanabby.cargar("fondoCaja", { monto: 1000 }, (v) => v && Number.isFinite(Number(v.monto))).monto;
    const FONDO_INICIAL = D.redondear(FONDO_ANTERIOR);
    const EFECTIVO_ESPERADO = D.redondear(FONDO_INICIAL + MOVIMIENTO_EFECTIVO);

    function pintarCorte() {
        $("fondo-inicial").textContent = `${moneda(FONDO_INICIAL)} MXN`;
        $("efectivo-esperado").textContent = `${moneda(EFECTIVO_ESPERADO)} MXN`;
        $("reporte-fondo-inicial").textContent = `${moneda(FONDO_INICIAL)} MXN`;
        actualizarDiferencia();
        actualizarFondo();
    }

    // Fondo elegido para mañana (centavos) o error. Opciones rápidas $150, $200, $300 u otro monto.
    function fondoElegido() {
        const opcion = document.querySelector('input[name="fondo-manana"]:checked')?.value;

        if (!opcion) return { error: "Elige con cuánto queda la caja para mañana ($150, $200, $300 u otro monto)." };

        if (opcion === "otro") {
            return D.leerMonto(valor("fondo-otro-monto"), { campo: "El fondo del día siguiente", permitirCero: true, max: 100000 });
        }

        return { centavos: D.aCentavos(opcion), error: "" };
    }

    // Verificación del fondo: lo contado físicamente debe coincidir con lo elegido.
    function estadoDelFondo() {
        const fondo = fondoElegido();

        if (fondo.error) return { error: fondo.error };

        const conteo = D.leerMonto(valor("conteo-real"), { campo: "El conteo físico", permitirCero: true, max: 10000000 });

        if (!conteo.error && fondo.centavos > conteo.centavos) {
            return { error: `El fondo (${moneda(D.deCentavos(fondo.centavos))}) no puede ser mayor al efectivo contado (${moneda(D.deCentavos(conteo.centavos))}).` };
        }

        if (!valor("fondo-contado")) return { error: "Cuenta físicamente el fondo y captúralo para verificarlo.", sinContar: true, fondoC: fondo.centavos };

        const contado = D.leerMonto(valor("fondo-contado"), { campo: "El fondo contado", permitirCero: true, max: 100000 });

        if (contado.error) return { error: contado.error };

        if (contado.centavos !== fondo.centavos) {
            return {
                error: `El fondo contado (${moneda(D.deCentavos(contado.centavos))}) no coincide con el fondo elegido (${moneda(D.deCentavos(fondo.centavos))}). Vuelve a contarlo.`,
                noCoincide: true, fondoC: fondo.centavos
            };
        }

        return { error: "", fondoC: fondo.centavos, conteoC: conteo.centavos };
    }

    function actualizarFondo() {
        const opcion = document.querySelector('input[name="fondo-manana"]:checked')?.value;

        $("campo-fondo-otro").classList.toggle("d-none", opcion !== "otro");

        const estado = estadoDelFondo();
        const badge = $("estado-fondo");

        if (!estado.error) {
            badge.textContent = "● Fondo verificado";
            badge.className = "badge estado-pagado";
        } else if (estado.noCoincide) {
            badge.textContent = "● No coincide";
            badge.className = "badge estado-cancelado";
        } else {
            badge.textContent = "● Fondo sin verificar";
            badge.className = "badge estado-pendiente";
        }

        const fondoC = estado.fondoC ?? (fondoElegido().error ? null : fondoElegido().centavos);
        const conteo = D.leerMonto(valor("conteo-real"), { permitirCero: true, max: 10000000 });
        const retiroC = fondoC === null || conteo.error ? 0 : Math.max(conteo.centavos - fondoC, 0);

        $("retiro-caja").textContent = `${moneda(D.deCentavos(retiroC))} MXN`;
    }

    document.querySelectorAll('input[name="fondo-manana"]').forEach((o) => o.addEventListener("change", actualizarFondo));
    $("fondo-otro-monto").addEventListener("input", actualizarFondo);
    $("fondo-contado").addEventListener("input", actualizarFondo);

    // Primer problema que impide cerrar la caja, o "".
    function validarCierre() {
        if (conteoReal.value.trim() === "") return "Captura el conteo real de efectivo antes de cerrar la caja.";

        const conteo = D.leerMonto(conteoReal.value, { campo: "El conteo real", permitirCero: true, max: 10000000 });

        if (conteo.error) return conteo.error;

        return estadoDelFondo().error;
    }

    function anunciarCierreDeCaja() {
        const contadoC = D.leerMonto(conteoReal.value, { permitirCero: true, max: 10000000 }).centavos;
        const diferencia = D.deCentavos(contadoC - D.aCentavos(EFECTIVO_ESPERADO));
        const { fondoC } = estadoDelFondo();
        const fondo = D.deCentavos(fondoC);
        const retiro = D.deCentavos(contadoC - fondoC);

        Vanabby.guardar("fondoCaja", { monto: fondo, fecha: Vanabby.fechaISO() });

        $("fondo-final").textContent = `${moneda(fondo)} MXN`;
        $("retiro-final").textContent = `${moneda(retiro)} MXN`;
        $("reporte-fondo-manana").textContent = `${moneda(fondo)} MXN`;

        Vanabby.auditar("Cierre de caja", {
            registro: "Turno matutino",
            antes: `Esperado ${moneda(EFECTIVO_ESPERADO)}`,
            despues: `Contado ${moneda(D.deCentavos(contadoC))} · diferencia ${moneda(diferencia)} · fondo para mañana ${moneda(fondo)}`,
            sensible: diferencia !== 0,
            titulo: diferencia === 0 ? "Cierre de caja sin diferencias" : "Cierre de caja con diferencia"
        });

        Vanabby.toast(
            diferencia === 0
                ? `Caja cerrada sin diferencias. Queda un fondo de ${moneda(fondo)}.`
                : `Caja cerrada con una diferencia de ${moneda(diferencia)}. Queda un fondo de ${moneda(fondo)}.`,
            diferencia === 0 ? "ok" : "error"
        );
    }

    // Diferencia del corte de caja

    function actualizarDiferencia() {
        const cantidad = D.leerMonto(conteoReal.value, { permitirCero: true, max: 10000000 });

        // Se calcula en centavos para evitar residuos de punto flotante.
        const diferencia = D.deCentavos((cantidad.error ? 0 : cantidad.centavos) - D.aCentavos(EFECTIVO_ESPERADO));

        const texto = `${moneda(diferencia)} MXN`;
        const clase = `badge ${diferencia === 0 ? "estado-pagado" : "estado-cancelado"}`;

        diferenciaCaja.textContent = `● Diferencia: ${texto}`;
        diferenciaFinal.textContent = texto;

        diferenciaCaja.className = clase;
        diferenciaFinal.className = clase;
        actualizarFondo();
    }

    conteoReal.addEventListener("input", actualizarDiferencia);

    // Evitar envíos reales de formularios (el de pago se maneja arriba)

    Vanabby.bloquearEnvios(formularioPago);

    // Inicialización

    pintarResumen();
    actualizarAnticipo();
    pintarCorte();
    filtrarPagos();
})();

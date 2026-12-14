/* ===== Monitoreo conectado a Java y PostgreSQL ===== */
(() => {
  "use strict";

  const { $, escapar, moneda, normalizar } = Vanabby;

  const P = Vanabby.paginacion;
  const tamanosMonitoreo = {};

  function paginarTablaMonitoreo(tbody, clave) {
    const contenedor = tbody.closest(".global-table-scroll");
    const filas = [...tbody.rows].filter(fila => fila.cells.length > 1);
    let pagina = 1;

    let control = contenedor.previousElementSibling;
    if (!control?.classList.contains("control-pagina-monitoreo")) {
      control = document.createElement("div");
      control.className = "control-pagina-monitoreo";
      control.innerHTML = `
        <label for="por-pagina-${clave}">Registros por página</label>
        <select id="por-pagina-${clave}" class="mini-select selector-por-pagina">
          <option value="10">10</option>
          <option value="30">30</option>
          <option value="100">100</option>
        </select>`;
      contenedor.before(control);
    }

    let pie = contenedor.nextElementSibling;
    if (!pie?.classList.contains("pie-pagina-monitoreo")) {
      pie = document.createElement("div");
      pie.className = "pie-pagina-monitoreo";
      pie.innerHTML = `<span class="muted small"></span><nav aria-label="Paginación del listado"></nav>`;
      contenedor.after(pie);
    }

    const selector = control.querySelector("select");
    selector.value = String(tamanosMonitoreo[clave] ?? P.INICIAL);

    function actualizar() {
      const respuesta = P.paginarLista(filas, { pagina, porPagina: Number(selector.value) });
      pagina = respuesta.pagina;
      const visibles = new Set(respuesta.datos);
      filas.forEach(fila => { fila.hidden = !visibles.has(fila); });
      pie.querySelector("span").textContent =
        `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} registros`;
      P.pintarPaginador(pie.querySelector("nav"), respuesta, numero => {
        pagina = numero;
        actualizar();
      });
    }

    selector.onchange = () => {
      tamanosMonitoreo[clave] = P.porPaginaValido(selector.value);
      pagina = 1;
      actualizar();
    };

    actualizar();
  }
  const esc = v => escapar(String(v ?? "—"));
  const num = v => Number(v ?? 0);
  const fecha = v => String(v ?? "—").slice(0, 16);
  const dinero = v => moneda(num(v));
  const vacio = (n, texto = "Sin registros.") =>
    `<tr><td colspan="${n}" class="muted" style="text-align:center;padding:24px">${esc(texto)}</td></tr>`;

  const vistas = [...document.querySelectorAll(".view")];
  const periodos = {
    pedidos: "mes",
    almacen: "mes",
    clientes: "mes"
  };

  const etiquetas = {
    hoy: "Hoy",
    semana: "Últimos 7 días",
    mes: "Últimos 30 días"
  };

  const rangos = {};

  function etiquetaPeriodo(modulo) {
    const rango = rangos[modulo];

    return periodos[modulo] === "custom" && rango
      ? `${rango.desde} al ${rango.hasta}`
      : etiquetas[periodos[modulo]];
  }

  let pedidos, almacen, clientes, consumo;
  let bitacora = [];
  let modoRanking = "mas";
  let soloSensibles = false;
  let preparado = false;

  function ir(id) {
    if (!preparado) return;

    if (location.hash === "#" + id)
      mostrarVista(id);
    else
      location.hash = id;
  }

  function mostrarVista(id) {
    if (!preparado) return;

    const destino = vistas.find(v => v.id === id)
      || $("v-hub");

    vistas.forEach(v => v.hidden = v !== destino);

    $("tituloVista").textContent = destino.dataset.title;
    window.scrollTo({ top: 0 });
  }

  function kpi(titulo, valor, descripcion, icono) {
    return `
      <div class="card kpi">
        <div>
          <small class="muted">${esc(titulo)}</small>
          <div class="big">${esc(valor)}</div>
          <small class="muted">${esc(descripcion)}</small>
        </div>
        <span class="ico"><i class="bi ${icono}"></i></span>
      </div>`;
  }

  function criticos() {
    return almacen.insumos.filter(i =>
      num(i.vigente) <= num(i.minimo)
    );
  }

  function renderHub() {
    const badges = document.querySelectorAll(
      "#v-hub .hub-card__top .badge"
    );

    const ruta = pedidos.activos.filter(
      p => p.estado_pedido_id === 5
    ).length;

    const r = clientes.resumen;
    const retorno = r.total
      ? (100 * r.recurrentes / r.total).toFixed(1)
      : "0";

    badges[0].textContent = `${ruta} en ruta`;
    badges[1].textContent = `${criticos().length} insumos en mínimo`;
    badges[2].textContent = `${retorno}% retorno`;
    badges[3].textContent = `${bitacora.length} movimientos`;

    $("v-hub").querySelector(".ok-dot").textContent =
      "Consultas conectadas a PostgreSQL";
  }

  /* ===== PEDIDOS Y ENVÍOS ===== */

  const estados = {
    1: "Pendiente",
    2: "Confirmado",
    3: "En cocina",
    4: "Listo",
    5: "En camino",
    6: "Entregado",
    7: "Cancelado"
  };

  function renderPedidos() {
    const r = pedidos.resumen;

    $("pedOperacion").textContent =
      etiquetaPeriodo("pedidos") +
      " · Pedidos registrados en el periodo";

    $("kpisPedidos").innerHTML =
      kpi("Pendientes", r.pendientes, "Por confirmar", "bi-clock") +
      kpi("En preparación", r.preparacion, "Pedidos en cocina", "bi-egg-fried") +
      kpi("En camino", r.en_ruta, "Envíos en ruta", "bi-truck") +
      kpi("Retrasados", r.retrasados, "Entregas pendientes fuera de plazo", "bi-exclamation-triangle");

    const puntualidad = r.puntualidad == null
      ? "Sin datos"
      : `${r.puntualidad}%`;

    $("efValor").textContent = puntualidad;
    $("efBar").style.width = `${num(r.puntualidad)}%`;
    $("efRing").style.setProperty("--p", num(r.puntualidad));

    const stats = document.querySelectorAll(
      "#v-pedidos .mini-stats b"
    );

    [
      r.entregados,
      r.cancelados,
      r.retrasados,
      r.minutos_entrega == null
        ? "Sin datos"
        : `${r.minutos_entrega} min`
    ].forEach((v, i) => stats[i].textContent = v);

    const alertas = pedidos.activos.filter(p => p.retrasado);

    document.querySelector("#v-pedidos .alerta").innerHTML =
      alertas.length
        ? alertas.map(p => `
            <p><b>Pedido #${p.pedido_id} retrasado</b></p>
            <p class="small">${esc(p.cliente)} · Entrega programada:
            ${esc(fecha(p.fecha_entrega_programada))}</p>
          `).join("")
        : "<p>No hay pedidos activos retrasados.</p>";

    renderTracking();
  }

  function renderTracking() {
    const filtro = $("filtroTracking").value;

    const lista = pedidos.activos.filter(p =>
      !filtro || estados[p.estado_pedido_id] === filtro
    );

    $("tbodyTracking").innerHTML = lista.map(p => `
      <tr>
        <td class="link">#PB-${String(p.pedido_id).padStart(4, "0")}</td>
        <td>${esc(p.cliente)}</td>
        <td>${esc(fecha(p.fecha_entrega_programada))}</td>
        <td>
          <span class="badge ${p.retrasado ? "badge-red" : "badge-lilac"}">
            ${esc(estados[p.estado_pedido_id])}
          </span>
        </td>
        <td>${esc(p.conductor)}</td>
        <td>
          <button class="btn-icon" data-seguir="${p.pedido_id}" title="Ver seguimiento">
            <i class="bi bi-eye"></i>
          </button>
        </td>
      </tr>
    `).join("") || vacio(6);

    $("pieTracking").textContent =
      `Mostrando ${lista.length} de ${pedidos.activos.length} pedidos activos`;
    paginarTablaMonitoreo($("tbodyTracking"), "tracking");
  }

  function abrirSeguimiento(id) {
    const p = pedidos.activos.find(x => x.pedido_id === id);

    if (!p)
      return Vanabby.toast("No hay pedidos activos.");

    const vista = $("v-seguimiento");

    vista.dataset.title = `Seguimiento de pedido #${p.pedido_id}`;

    vista.innerHTML = `
      <button class="link-back" data-go="v-pedidos">
        ← Volver a Monitoreo de Pedidos
      </button>

      <div class="card">
        <h2>Pedido #${p.pedido_id}</h2>
        <p>${esc(p.cliente)}</p>
        <span class="badge badge-lilac">${esc(p.estado)}</span>
        ${p.retrasado ? '<span class="badge badge-red">Retrasado</span>' : ""}
      </div>

      <div class="two-col mt">
        <div class="card">
          <h3>Seguimiento del pedido</h3>
          <p>Registro: ${esc(fecha(p.fecha_pedido))}</p>
          <p>Entrega programada: ${esc(fecha(p.fecha_entrega_programada))}</p>
          <p>Salida: ${esc(fecha(p.fecha_salida))}</p>
          <p>Entrega real: ${esc(fecha(p.fecha_entrega_real))}</p>
        </div>
        <div class="card">
          <h3>Envío y repartidor</h3>
          <p>Envío: ${esc(p.envio_id)}</p>
          <p>Repartidor: ${esc(p.conductor)}</p>
          <p class="muted small">Seguimiento GPS no disponible.</p>
        </div>
      </div>`;

    ir("v-seguimiento");
  }

  /* ===== PRODUCTOS Y ALMACÉN ===== */

  function renderAlmacen() {
    const categoria = $("filtroCat").value;

    const categorias = [...new Set(
      almacen.productos.map(p => p.categoria)
    )].sort();

    $("filtroCat").innerHTML =
      '<option value="">Todas las categorías</option>' +
      categorias.map(c =>
        `<option>${esc(c)}</option>`
      ).join("");

    $("filtroCat").value = categorias.includes(categoria)
      ? categoria : "";

    const top = almacen.productos.find(p => p.ventas > 0);
    const crit = criticos();
    const cad = almacen.caducidades[0];

    document.querySelector("#v-almacen .kpis").innerHTML =
      kpi("Top producto",
        top?.nombre ?? "Sin ventas",
        top ? `${top.ventas} unidades vendidas` : etiquetaPeriodo("almacen"),
        "bi-cake2") +
      kpi("Insumos en mínimo",
        crit.length,
        crit.map(i => i.nombre).join(", ") || "Sin alertas",
        "bi-flower1") +
      kpi("Próxima caducidad",
        cad?.nombre ?? "Sin caducidades próximas",
        cad ? `${cad.dias} días` : "Próximos 7 días",
        "bi-hourglass-split");

    renderRanking();

    $("materiaCritica").innerHTML = crit.map(i => `
      <div class="mp-row">
        <div class="row-between">
          <span>${esc(i.nombre)}</span>
          <b class="red">${i.vigente} ${esc(i.unidad)}</b>
        </div>
        <small class="muted">Mínimo: ${i.minimo} ${esc(i.unidad)}</small>
      </div>
    `).join("") || '<p class="muted">Sin insumos críticos.</p>';

    $("porCaducar").innerHTML = almacen.caducidades.map(l => `
      <div class="cad-row">
        <div>
          <b>${esc(l.nombre)}</b>
          <br><small>${esc(l.numero_lote)} · ${esc(l.caducidad)}</small>
        </div>
        <span class="badge badge-orange">${l.dias} días</span>
      </div>
    `).join("") || '<p class="muted">Sin lotes próximos a caducar.</p>';

    const tips = document.querySelectorAll("#v-almacen .tip");

    tips[0].textContent =
      "Clasificación basada en ventas pagadas y existencias actuales.";

    tips[1].innerHTML = `
      Consumo real de ingredientes
      <br><small>Consulta los registros de producción y sus lotes.</small>
      <button class="btn btn-outline mt" data-go="v-consumo">
        Ver analítica de consumo →
      </button>`;
  }

  function renderRanking() {
    const categoria = $("filtroCat").value;

    const lista = almacen.productos
      .filter(p => !categoria || p.categoria === categoria)
      .sort((a, b) => modoRanking === "mas"
        ? b.ventas - a.ventas
        : a.ventas - b.ventas);

    $("v-almacen").querySelectorAll("thead th")[2].textContent =
      "Ventas del periodo";

    $("tbodyRanking").innerHTML = lista.map(p => `
      <tr>
        <td>${esc(p.nombre)}</td>
        <td>${esc(p.categoria)}</td>
        <td><b>${p.ventas} uds.</b></td>
        <td>
          <span class="badge ${p.stock <= p.minimo ? "badge-red" : "badge-green"}">
            ${p.stock} uds.
          </span>
        </td>
        <td>Mínimo: ${p.minimo}</td>
      </tr>
    `).join("") || vacio(5);
    paginarTablaMonitoreo($("tbodyRanking"), "ranking");
  }

  /* ===== CONSUMO DE INGREDIENTES ===== */

  function abrirConsumo(id) {
    const lista = almacen.insumos;
    const i = lista.find(x => x.ingrediente_id === id)
      || lista.find(x => x.nombre === "Harina de trigo")
      || lista[0];

    if (!i)
      return Vanabby.toast("Sin ingredientes registrados.");

    const historial = consumo.historial.filter(
      x => x.ingrediente_id === i.ingrediente_id
    );

    const lotes = consumo.lotes.filter(
      x => x.ingrediente_id === i.ingrediente_id
    );

    const total = historial.reduce(
      (s, x) => s + num(x.consumo), 0
    );

    const vista = $("v-consumo");

    vista.dataset.title = `Analítica de Consumo - ${i.nombre}`;

    vista.innerHTML = `
      <button class="link-back" data-go="v-almacen">
        ← Volver a Monitoreo de Almacén
      </button>
      <div class="row-between mb">
        <h2>${esc(i.nombre)}</h2>
        <select id="seleccionConsumo" class="mini-select">
          ${lista.map(x => `
            <option value="${x.ingrediente_id}"
              ${x.ingrediente_id === i.ingrediente_id ? "selected" : ""}>
              ${esc(x.nombre)}
            </option>
          `).join("")}
        </select>
      </div>

      <div class="kpis kpis3">
        ${kpi("Stock vigente", `${i.vigente} ${i.unidad}`, `Mínimo: ${i.minimo}`, "bi-box-seam")}
        ${kpi("Consumo registrado", `${Number(total.toFixed(4))} ${i.unidad}`, "Últimos 30 días", "bi-graph-up-arrow")}
        ${kpi("Promedio diario registrado", `${Number((total / 30).toFixed(4))} ${i.unidad}`, "Consumo de producción / 30 días", "bi-calendar-check")}
      </div>

      <div class="two-col">
        <div class="card">
          <h3>Consumo histórico</h3>
          <div class="global-table-scroll">
            <table class="tabla">
              <thead><tr><th>Fecha</th><th>Cantidad consumida</th></tr></thead>
              <tbody>
                ${historial.map(x => `
                  <tr><td>${esc(x.fecha)}</td>
                  <td>${x.consumo} ${esc(x.unidad)}</td></tr>
                `).join("") || vacio(2)}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <h3>Lotes registrados</h3>
          <div class="global-table-scroll">
            <table class="tabla">
              <thead><tr><th>Lote</th><th>Cantidad</th><th>Caducidad</th><th>Estado</th></tr></thead>
              <tbody>
                ${lotes.map(l => `
                  <tr><td>${esc(l.numero_lote)}</td>
                  <td>${l.cantidad} ${esc(l.unidad)}</td>
                  <td>${esc(l.caducidad)}</td>
                  <td>${esc(l.estado)}</td></tr>
                `).join("") || vacio(4)}
              </tbody>
            </table>
          </div>
          <p class="muted small">Sin medición de tiempos reales de entrega de proveedores.</p>
        </div>
      </div>`;

    $("seleccionConsumo").addEventListener("change", e =>
      abrirConsumo(Number(e.target.value))
    );

    paginarTablaMonitoreo($("v-consumo").querySelectorAll("tbody")[1], "lotes-monitoreo");
    ir("v-consumo");
  }

  /* ===== CLIENTES Y VENTAS ===== */

  function renderClientes() {
    const r = clientes.resumen;

    const retorno = r.total
      ? 100 * r.recurrentes / r.total
      : 0;

    const cards = document.querySelectorAll(
      "#v-clientes .two-col.rev > .card"
    );

    cards[0].innerHTML = `
      <h3>Resumen de clientes compradores</h3>
      <div class="mini-stats three">
        <div><b>${r.recurrentes}</b><small>Recurrentes</small></div>
        <div><b>${r.primera_compra}</b><small>Primera compra</small></div>
        <div><b>${r.total}</b><small>Total</small></div>
      </div>
      <div class="bar"><i style="width:${retorno}%"></i></div>
      <p class="badge badge-lilac mt">${retorno.toFixed(1)}% tasa de retorno</p>
      <p class="muted small">${esc(etiquetaPeriodo("clientes"))}</p>`;

    cards[1].innerHTML = `
      <h3>Clientes registrados · Historial completo</h3>
      <div class="global-table-scroll">
        <table class="tabla">
          <thead><tr><th>Cliente</th><th>Compras pagadas</th><th>Total</th><th>Perfil</th></tr></thead>
          <tbody>
            ${clientes.clientes.map(c => `
              <tr>
                <td>${esc(c.nombre)}</td>
                <td>${c.compras}</td>
                <td>${esc(dinero(c.total))}</td>
                <td><button class="btn-icon" data-cliente="${c.cliente_id}" title="Ver perfil">
                  <i class="bi bi-eye"></i>
                </button></td>
              </tr>
            `).join("") || vacio(4)}
          </tbody>
        </table>
      </div>
      <p class="muted small">Reseñas y calificaciones no disponibles.</p>`;

    const grupos = new Map();

    clientes.ventas.forEach(v => {
      const clave = periodos.clientes === "hoy"
        ? v.fecha.slice(11, 16)
        : v.fecha.slice(0, 10);

      grupos.set(clave, (grupos.get(clave) || 0) + num(v.total));
    });

    const ventas = [...grupos.entries()];
    const total = ventas.reduce((s, [, v]) => s + v, 0);
    const max = Math.max(1, ...ventas.map(([, v]) => v));

    $("ventasTotal").textContent =
      `${etiquetaPeriodo("clientes")} · ${dinero(total)} MXN`;

    $("chartVentas").innerHTML = ventas.map(([f, v]) => `
      <div class="col" title="${esc(f)}: ${esc(dinero(v))}">
        <span>${esc(dinero(v))}</span>
        <i style="height:${100 * v / max}%"></i>
        <span>${esc(f)}</span>
      </div>
    `).join("") || '<p class="muted">Sin ventas pagadas en el periodo.</p>';

    $("ventasHoy").textContent =
      `Total del periodo: ${dinero(total)}`;

    const pie = cards[2].querySelector(".row-between.small.mt");
    if (pie) pie.querySelector(".ok-dot").textContent = "";

    cards[2].querySelector(".row-between .muted").textContent =
      etiquetaPeriodo("clientes");

    const dias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    $("heatmap").innerHTML = `
      <div class="global-table-scroll">
        <table class="tabla">
          <thead><tr><th>Día</th><th>Hora</th><th>Ventas</th></tr></thead>
          <tbody>
            ${clientes.demanda.map(d => `
              <tr>
                <td>${dias[d.dia - 1]}</td>
                <td>${String(d.hora).padStart(2, "0")}:00</td>
                <td>${d.operaciones}</td>
              </tr>
            `).join("") || vacio(3)}
          </tbody>
        </table>
      </div>`;
    paginarTablaMonitoreo(cards[1].querySelector("tbody"), "clientes-monitoreo");
  }

  function abrirCliente(id) {
    const c = clientes.clientes.find(x => x.cliente_id === id);
    if (!c) return;

    const historial = clientes.historial.filter(
      v => v.cliente_id === id
    );

    const vista = $("v-cliente-detalle");

    vista.dataset.title = `Analítica de Cliente - ${c.nombre}`;

    vista.innerHTML = `
      <button class="link-back" data-go="v-clientes">
        ← Volver a Monitoreo de Clientes
      </button>
      <div class="card perfil">
        <div>
          <h2>${esc(c.nombre)}</h2>
          <p class="muted small">${esc(c.correo)} · ${esc(c.telefono)}</p>
        </div>
        <div class="perfil__k">
          <small>Total de compras pagadas</small>
          <b>${esc(dinero(c.total))}</b>
        </div>
        <div class="perfil__k">
          <small>Compras</small><b>${c.compras}</b>
        </div>
        <div class="perfil__k">
          <small>Ticket promedio</small><b>${esc(dinero(c.ticket_promedio))}</b>
        </div>
      </div>
      <div class="card mt">
        <h3>Historial de ventas</h3>
        <div class="global-table-scroll">
          <table class="tabla">
            <thead><tr><th>Venta</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Estado</th></tr></thead>
            <tbody>
              ${historial.map(v => `
                <tr>
                  <td>#${v.venta_id}</td>
                  <td>${esc(fecha(v.fecha))}</td>
                  <td>${esc(v.productos)}</td>
                  <td>${esc(dinero(v.total))}</td>
                  <td>${esc(v.estado)}</td>
                </tr>
              `).join("") || vacio(5)}
            </tbody>
          </table>
        </div>
      </div>`;

    paginarTablaMonitoreo($("v-cliente-detalle").querySelector("tbody"), "historial-cliente");
    ir("v-cliente-detalle");
  }

  /* ===== BITÁCORA DE MOVIMIENTOS ===== */

  function llenarFiltrosAud() {
    $("audRol").innerHTML = '<option value="">Rol</option>' +
      ["ADMIN", "GERENTE", "REPOSTERO", "CAJERO", "SUPERVISOR", "MARKETING", "REPARTIDOR", "—"].map(r =>
        `<option>${esc(r)}</option>`
      ).join("");

    $("audModulo").innerHTML = '<option value="">Módulo</option>' +
      [...new Set(bitacora.map(b => b.modulo))].map(m =>
        `<option>${esc(m)}</option>`
      ).join("");

    $("v-auditoria").querySelector(".row-between.mb > span").textContent =
      "Movimientos registrados en PostgreSQL · Solo consulta";

    $("v-auditoria").querySelector(".card.nopad > p").textContent =
      "La bitácora muestra bloqueos, desbloqueos, pagos y producción registrados.";
  }

  function filtrarBitacora() {
    const q = normalizar($("audBuscar").value);

    return bitacora.filter(b =>
      (!q || normalizar(`${b.usuario} ${b.accion} ${b.registro}`).includes(q)) &&
      (!$("audRol").value || b.rol === $("audRol").value) &&
      (!$("audModulo").value || b.modulo === $("audModulo").value) &&
      (!$("audFecha").value || b.fecha === $("audFecha").value) &&
      (!soloSensibles || b.sensible)
    );
  }

  function renderBitacora() {
    const lista = filtrarBitacora();

    $("contSensibles").textContent =
      `${bitacora.filter(b => b.sensible).length} acciones sensibles`;

    $("audResumen").textContent = `${lista.length} registros`;

    $("tbodyAud").innerHTML = lista.map(b => `
      <tr class="${b.sensible ? "sensible" : ""}">
        <td>${esc(b.fecha)}<br><small>${esc(b.hora)} · ${esc(b.id)}</small></td>
        <td>${esc(b.usuario)}</td>
        <td>${esc(b.rol)}</td>
        <td>${esc(b.modulo)}</td>
        <td>${esc(b.accion)}</td>
        <td>${esc(b.registro)}</td>
        <td>${esc(b.anterior)} → <b>${esc(b.nuevo)}</b></td>
        <td>${esc(b.ip)}</td>
        <td>${esc(b.dispositivo)}</td>
        <td><button class="btn-icon" data-inspeccionar="${esc(b.id)}" title="Inspeccionar">
          <i class="bi bi-eye"></i>
        </button></td>
      </tr>
    `).join("") || vacio(10);
    paginarTablaMonitoreo($("tbodyAud"), "auditoria");
  }

  function abrirInspeccion(id) {
    const r = bitacora.find(b => b.id === id);
    if (!r) return;

    $("v-inspeccion").dataset.title =
      `Inspección de Registro ${r.id}`;

    $("inspAlerta").hidden = !r.sensible;
    $("inspAlerta").textContent = "Acción sensible registrada";
    $("inspTitulo").textContent = `${r.accion} · ${r.registro}`;
    $("inspSub").textContent = `${r.fecha} ${r.hora} · ${r.modulo}`;

    const dato = (t, v) =>
      `<div class="dato"><small>${esc(t)}</small><b>${esc(v)}</b></div>`;

    $("inspDatos").innerHTML =
      dato("Usuario", r.usuario) +
      dato("Rol actual", r.rol) +
      dato("IP", r.ip) +
      dato("Dispositivo", r.dispositivo);

    $("inspValores").innerHTML =
      dato("Anterior", r.anterior) + dato("Nuevo", r.nuevo);

    $("v-inspeccion").querySelector(".row-between.mt:last-child > div").innerHTML =
      '<b class="small">Movimiento registrado</b><br><small class="muted">Consulta del registro disponible en PostgreSQL.</small>';

    ir("v-inspeccion");
  }

  function exportarBitacora() {
    const columnas = [
      "id", "fecha", "hora", "usuario", "rol", "modulo",
      "accion", "registro", "anterior", "nuevo", "ip", "dispositivo"
    ];

    const filas = [
      columnas,
      ...filtrarBitacora().map(b => columnas.map(c => b[c]))
    ];

    const celda = v => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };

    const csv = filas.map(f => f.map(celda).join(",")).join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    );

    const a = document.createElement("a");
    a.href = url;
    a.download = "bitacora_vanabby.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ===== NAVEGACIÓN Y FILTROS ===== */

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-go]");

    if (b) {
      const destino = b.dataset.go;

      if (destino === "v-consumo")
        return abrirConsumo();

      if (destino === "v-seguimiento")
        return abrirSeguimiento(pedidos.activos[0]?.pedido_id);

      if (destino === "v-cliente-detalle")
        return abrirCliente(clientes.clientes[0]?.cliente_id);

      ir(destino);
    }

    const pedido = e.target.closest("[data-seguir]");
    if (pedido) abrirSeguimiento(Number(pedido.dataset.seguir));

    const cliente = e.target.closest("[data-cliente]");
    if (cliente) abrirCliente(Number(cliente.dataset.cliente));

    const registro = e.target.closest("[data-inspeccionar]");
    if (registro) abrirInspeccion(registro.dataset.inspeccionar);
  });

  window.addEventListener("hashchange", () =>
    mostrarVista(location.hash.slice(1))
  );

  $("filtroTracking").addEventListener("change", renderTracking);
  $("filtroCat").addEventListener("change", renderRanking);

  $("filtroTracking").insertAdjacentHTML(
    "beforeend", "<option>Confirmado</option>"
  );

  $("tabsRanking").addEventListener("click", e => {
    const b = e.target.closest("[data-rank]");
    if (!b) return;

    modoRanking = b.dataset.rank;

    $("tabsRanking").querySelectorAll("button").forEach(x =>
      x.classList.toggle("active", x === b)
    );

    renderRanking();
  });

  ["audBuscar", "audRol", "audModulo", "audFecha"].forEach(id =>
    $(id).addEventListener("input", renderBitacora)
  );

  $("audSensibles").addEventListener("click", e => {
    soloSensibles = !soloSensibles;
    e.currentTarget.classList.toggle("activo", soloSensibles);
    renderBitacora();
  });

  $("btnExportarBitacora").addEventListener("click", exportarBitacora);
  $("btnReportePDF").addEventListener("click", () => window.print());

  document.querySelectorAll("[data-periodo-group]").forEach(grupo => {
    const modulo = grupo.dataset.periodoGroup;
    const form = grupo.nextElementSibling;
    const desde = form.elements.desde;
    const hasta = form.elements.hasta;
    const hoy = Vanabby.fechaISO();

    desde.value = hoy;
    hasta.value = hoy;
    desde.max = hoy;
    hasta.max = hoy;

    grupo.querySelectorAll("button").forEach(b => {
      b.classList.toggle("active", b.dataset.periodo === "mes");
    });

    let consultando = false;

    async function aplicar(periodo, rango = null) {
      if (!preparado || consultando) return;

      consultando = true;

      try {
        const parametros = new URLSearchParams({ periodo });

        if (rango) {
          parametros.set("desde", rango.desde);
          parametros.set("hasta", rango.hasta);
        }

        const datos = await Vanabby.api.get(
          `/monitoreo/${modulo}?${parametros}`
        );

        periodos[modulo] = periodo;
        rangos[modulo] = rango;

        if (modulo === "pedidos") {
          pedidos = datos;
          renderPedidos();
        }

        if (modulo === "almacen") {
          almacen = datos;
          renderAlmacen();
        }

        if (modulo === "clientes") {
          clientes = datos;
          renderClientes();
        }

        grupo.querySelectorAll("button").forEach(b =>
          b.classList.toggle("active", b.dataset.periodo === periodo)
        );

        form.hidden = periodo !== "custom";
        renderHub();

      } catch (error) {
        Vanabby.toast(error.message, "error");
      } finally {
        consultando = false;
      }
    }

    grupo.addEventListener("click", e => {
      const b = e.target.closest("[data-periodo]");
      if (!b || !preparado) return;

      if (b.dataset.periodo === "custom") {
        form.hidden = false;
        desde.focus();
        return;
      }

      aplicar(b.dataset.periodo);
    });

    form.addEventListener("submit", e => {
      e.preventDefault();

      if (!desde.value || !hasta.value ||
          desde.value > hasta.value ||
          hasta.value > Vanabby.fechaISO()) {
        return Vanabby.toast("Selecciona un intervalo de fechas válido.", "error");
      }

      aplicar("custom", {
        desde: desde.value,
        hasta: hasta.value
      });
    });
  });

  /* ===== CARGA INICIAL ===== */

  async function iniciar() {
    vistas.forEach(v => v.hidden = true);
    $("tituloVista").textContent = "Consultando PostgreSQL...";

    try {
      [pedidos, almacen, clientes, consumo, bitacora] =
        await Promise.all(
          ["pedidos", "almacen", "clientes", "consumo", "auditoria"]
            .map(m => Vanabby.api.get(`/monitoreo/${m}?periodo=mes`))
        );

      renderHub();
      renderPedidos();
      renderAlmacen();
      renderClientes();
      llenarFiltrosAud();
      renderBitacora();

      preparado = true;

      const inicial = location.hash.slice(1);

      if (["v-consumo", "v-cliente-detalle",
           "v-seguimiento", "v-inspeccion"].includes(inicial)) {
        ir("v-hub");
      } else {
        mostrarVista(inicial || "v-hub");
      }

    } catch (error) {
      console.error("Monitoreo:", error);
      $("tituloVista").textContent = "No se pudieron cargar las consultas";
      Vanabby.toast(error.message, "error");
    }
  }

  iniciar();
})();

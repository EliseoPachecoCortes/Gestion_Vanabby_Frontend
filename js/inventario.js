/* ===== Inventario compartido: insumos y lotes con FEFO =====
   Lo usan Almacén (alta, ajustes, entradas por lote) y Producción (descuento por receta).
   FEFO: primero en caducar, primero en usar; los lotes caducados nunca se usan para producir. */
const Inventario = (() => {
  "use strict";

  /* Datos de ejemplo del mockup; "dias" = días desde hoy hasta que caduca el lote inicial. */
  const SEMILLA = [
    { nombre: "Harina de trigo", categoria: "Harinas", existencia: 25, unidad: "kg", minimo: 5, dias: 7 },
    { nombre: "Azúcar refinada", categoria: "Endulzantes", existencia: 4, unidad: "kg", minimo: 5, dias: 130 },
    { nombre: "Mantequilla sin sal", categoria: "Lácteos", existencia: 2, unidad: "kg", minimo: 5, dias: 20 },
    { nombre: "Huevos", categoria: "Huevos", existencia: 36, unidad: "pzas", minimo: 12, dias: 25 },
    { nombre: "Cacao en polvo", categoria: "Chocolates", existencia: 3, unidad: "kg", minimo: 5, dias: 200 },
    { nombre: "Vainilla", categoria: "Esencias", existencia: 250, unidad: "ml", minimo: 100, dias: 300 },
    { nombre: "Fresas", categoria: "Frutas", existencia: 3, unidad: "kg", minimo: 1, dias: 6 },
    { nombre: "Queso crema", categoria: "Lácteos", existencia: 2, unidad: "kg", minimo: 0.5, dias: 14 },
    { nombre: "Azúcar glass", categoria: "Endulzantes", existencia: 2, unidad: "kg", minimo: 0.5, dias: 180 },
    { nombre: "Limones", categoria: "Frutas", existencia: 2, unidad: "kg", minimo: 1, dias: 14 },
  ];

  const DIAS_POR_CADUCAR = 30;
  const redondear = (n) => Math.round(Number(n) * 10000) / 10000;

  let insumos = [];
  let lotes = [];

  function guardar() {
    Vanabby.guardar("insumos", insumos);
    Vanabby.guardar("lotes", lotes);
  }

  function cargar() {
    const i = Vanabby.cargar("insumos", null, Array.isArray);
    const l = Vanabby.cargar("lotes", null, Array.isArray);
    if (i && l) {
      insumos = i;
      lotes = l;
      const nuevos = SEMILLA.filter((s) => !insumos.some((existente) => mismo(existente.nombre, s.nombre)));
      nuevos.forEach(({ nombre, categoria, unidad, minimo }) => insumos.push({ nombre, categoria, unidad, minimo }));
      if (nuevos.length) guardar();
      return;
    }
    const hoy = Vanabby.fechaISO();
    insumos = SEMILLA.map(({ nombre, categoria, unidad, minimo }) => ({ nombre, categoria, unidad, minimo }));
    lotes = SEMILLA.map((s, n) => {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() + s.dias);
      return { id: n + 1, insumo: s.nombre, numero: `L-INI-${n + 1}`, cantidad: s.existencia, caducidad: Vanabby.fechaISO(fecha), entrada: hoy };
    });
    guardar();
  }

  const mismo = (a, b) => Vanabby.normalizar(a) === Vanabby.normalizar(b);
  const siguienteIdLote = () => Math.max(0, ...lotes.map((l) => l.id)) + 1;
  const caducado = (lote, hoy = Vanabby.fechaISO()) => Boolean(lote.caducidad) && lote.caducidad < hoy;

  /* Lotes de un insumo con existencia, ordenados por FEFO (sin fecha, al final). */
  function lotesDe(nombre) {
    return lotes
      .filter((l) => mismo(l.insumo, nombre) && l.cantidad > 0)
      .sort((a, b) => (a.caducidad || "9999-99-99").localeCompare(b.caducidad || "9999-99-99") || a.id - b.id);
  }

  const existencia = (nombre) => redondear(lotesDe(nombre).reduce((suma, l) => suma + l.cantidad, 0));
  const vigente = (nombre) => redondear(lotesDe(nombre).filter((l) => !caducado(l)).reduce((suma, l) => suma + l.cantidad, 0));

  function vista(insumo) {
    const activos = lotesDe(insumo.nombre);
    const total = existencia(insumo.nombre);
    return {
      ...insumo,
      existencia: total,
      caducidad: activos.find((l) => l.caducidad)?.caducidad ?? "",
      estado: Vanabby.estadoInsumo(total, insumo.minimo),
      lotesCaducados: activos.filter((l) => caducado(l)).length,
    };
  }

  const listar = () => insumos.map(vista);
  const buscar = (nombre) => insumos.find((i) => mismo(i.nombre, nombre)) ?? null;
  const obtener = (nombre) => {
    const i = buscar(nombre);
    return i ? vista(i) : null;
  };

  /* ---------- Altas, cambios y bajas ---------- */

  function crearInsumo({ nombre, categoria, unidad, minimo, existencia: inicial = 0, caducidad = "" }) {
    insumos.push({ nombre, categoria, unidad, minimo: Number(minimo) });
    if (Number(inicial) > 0) {
      lotes.push({ id: siguienteIdLote(), insumo: nombre, numero: "L-INICIAL", cantidad: Number(inicial), caducidad, entrada: Vanabby.fechaISO() });
    }
    guardar();
  }

  function cambiarInsumo(nombreActual, { nombre, categoria, unidad, minimo }) {
    const insumo = buscar(nombreActual);
    if (!insumo) return;
    if (nombre !== insumo.nombre) lotes.forEach((l) => { if (mismo(l.insumo, insumo.nombre)) l.insumo = nombre; });
    Object.assign(insumo, { nombre, categoria, unidad, minimo: Number(minimo) });
    guardar();
  }

  function eliminarInsumo(nombre) {
    insumos = insumos.filter((i) => !mismo(i.nombre, nombre));
    lotes = lotes.filter((l) => !mismo(l.insumo, nombre));
    guardar();
  }

  /* ---------- Entradas, ajustes y consumo ---------- */

  function registrarEntrada(nombre, { numero, cantidad, caducidad = "" }) {
    const n = String(numero ?? "").trim();
    const c = Number(cantidad);
    if (!buscar(nombre)) return { ok: false, error: "El insumo no existe." };
    if (!n) return { ok: false, error: "Escribe el número de lote." };
    if (lotes.some((l) => mismo(l.insumo, nombre) && mismo(l.numero, n))) return { ok: false, error: "Ese número de lote ya está registrado para este insumo." };
    if (!Number.isFinite(c) || c <= 0) return { ok: false, error: "La cantidad del lote debe ser mayor que 0." };
    lotes.push({ id: siguienteIdLote(), insumo: buscar(nombre).nombre, numero: n, cantidad: redondear(c), caducidad, entrada: Vanabby.fechaISO() });
    guardar();
    return { ok: true };
  }

  /* Reparte una cantidad entre lotes en orden FEFO. Devuelve los usos o null si no alcanza. */
  function repartir(candidatos, cantidad) {
    const usos = [];
    let falta = redondear(cantidad);
    for (const lote of candidatos) {
      if (falta <= 0) break;
      const toma = Math.min(lote.cantidad, falta);
      usos.push({ loteId: lote.id, numero: lote.numero, cantidad: redondear(toma) });
      falta = redondear(falta - toma);
    }
    return falta > 0 ? null : usos;
  }

  function aplicarUsos(usos) {
    usos.forEach((u) => {
      const lote = lotes.find((l) => l.id === u.loteId);
      if (lote) lote.cantidad = redondear(lote.cantidad - u.cantidad);
    });
  }

  /* Ajuste manual de existencia (merma, conteo físico…). Baja desde los lotes FEFO o agrega un lote de ajuste. */
  function ajustar(nombre, nuevaExistencia) {
    const actual = existencia(nombre);
    const nueva = redondear(nuevaExistencia);
    if (nueva === actual) return;
    if (nueva < actual) {
      aplicarUsos(repartir(lotesDe(nombre), actual - nueva));
    } else {
      const insumo = buscar(nombre);
      lotes.push({ id: siguienteIdLote(), insumo: insumo.nombre, numero: `AJUSTE-${siguienteIdLote()}`, cantidad: redondear(nueva - actual), caducidad: vista(insumo).caducidad, entrada: Vanabby.fechaISO() });
    }
    guardar();
  }

  /* Descuenta varios insumos de una vez (todo o nada). Solo usa lotes vigentes, en orden FEFO.
     requerimientos: [{ insumo, cantidad }] → { ok, usos } o { ok: false, faltantes } */
  function consumir(requerimientos) {
    const planes = [];
    const faltantes = [];
    const agrupados = new Map();
    requerimientos.forEach((r) => agrupados.set(r.insumo, redondear((agrupados.get(r.insumo) ?? 0) + Number(r.cantidad))));
    for (const [nombre, cantidad] of agrupados) {
      const usos = repartir(lotesDe(nombre).filter((l) => !caducado(l)), cantidad);
      if (usos) planes.push({ insumo: nombre, usos });
      else faltantes.push({ insumo: nombre, necesita: cantidad, vigente: vigente(nombre), unidad: buscar(nombre)?.unidad ?? "" });
    }
    if (faltantes.length) return { ok: false, faltantes };
    planes.forEach((p) => aplicarUsos(p.usos));
    guardar();
    return { ok: true, usos: planes.flatMap((p) => p.usos.map((u) => ({ insumo: p.insumo, ...u }))) };
  }

  /* ---------- Alertas y sugerencias ---------- */

  const sugerenciaCompra = () => listar()
    .filter((i) => i.estado !== "Disponible")
    .map((i) => {
      const objetivo = i.minimo * 2;
      const sugerida = Math.ceil((objetivo - i.existencia) * 100) / 100;
      return { nombre: i.nombre, unidad: i.unidad, existencia: i.existencia, minimo: i.minimo, estado: i.estado, sugerida };
    });

  /* Lotes con existencia que caducan en los próximos días (o ya caducaron). */
  function porCaducar(dias = DIAS_POR_CADUCAR) {
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    const tope = Vanabby.fechaISO(limite);
    return lotes.filter((l) => l.cantidad > 0 && l.caducidad && l.caducidad <= tope);
  }

  cargar();

  return {
    SEMILLA, DIAS_POR_CADUCAR,
    listar, obtener, buscar, lotesDe, existencia, vigente, caducado,
    crearInsumo, cambiarInsumo, eliminarInsumo, registrarEntrada, ajustar, consumir,
    sugerenciaCompra, porCaducar, recargar: cargar,
  };
})();

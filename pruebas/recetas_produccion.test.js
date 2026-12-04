const { abrir, ok, resumen, esperar } = require("./h");
const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };
const repostero = { usuario: "almacen", nombre: "Repostero de ejemplo", rol: "Repostero" };
(async () => {
  console.log("Recetas: editor en Productos");
  let p = await abrir("productos", { sesion: admin });
  p.$("detalle-nombre").textContent = "Pastel de terciopelo rojo";
  p.$("modal-receta").dispatchEvent(new p.w.Event("show.bs.modal"));
  ok(p.$("titulo-modal-receta").textContent.includes("terciopelo") && p.$("receta-version").textContent === "Versión 1", "abre la receta de Red Velvet (alias) en versión 1", p.$("titulo-modal-receta").textContent + "/" + p.$("receta-version").textContent);
  ok(p.w.document.querySelectorAll("#receta-ingredientes tr").length === 6 && p.w.document.querySelectorAll("#receta-pasos li").length === 4, "muestra 6 ingredientes y 4 pasos");
  // sin cambios
  p.clic(p.$("receta-guardar"));
  ok(p.toasts().some((t) => t.includes("No hay cambios")), "guardar sin cambios no sube versión");
  // agregar paso y cambiar cantidad
  p.clic(p.$("receta-agregar-paso"));
  const areas = p.w.document.querySelectorAll("#receta-pasos textarea"); areas[areas.length - 1].value = "Decorar con queso crema.";
  const cant = p.w.document.querySelector("#receta-ingredientes tr input"); cant.value = "0.5";
  p.clic(p.$("receta-guardar"));
  let rec = JSON.parse(p.crudo()["vanabby:recetas"])["red velvet"];
  ok(rec.version === 2 && rec.pasos.length === 5 && rec.ingredientes[0].cantidad === 0.5 && rec.historial.length === 2, "guardar con cambios crea la versión 2 con 5 pasos", JSON.stringify(rec.historial));
  ok(JSON.parse(p.crudo()["vanabby:bitacora"]).some((b) => b.accion === "Editar receta" && b.nuevo === "Versión 2"), "la bitácora registra la edición de la receta");
  // validaciones
  p.$("modal-receta").dispatchEvent(new p.w.Event("show.bs.modal"));
  p.clic(p.w.document.querySelector("[data-quitar-ingrediente]"));
  p.w.document.querySelectorAll("#receta-ingredientes tr").forEach((f, i) => { if (i > 0) f.remove(); });
  p.w.document.querySelector("#receta-ingredientes tr [data-quitar-ingrediente]")?.click();
  p.w.document.querySelectorAll("#receta-ingredientes tr").forEach((f) => f.remove());
  p.clic(p.$("receta-guardar"));
  ok(p.toasts().some((t) => t.includes("al menos un ingrediente")), "rechaza una receta sin ingredientes");
  p.$("modal-receta").dispatchEvent(new p.w.Event("show.bs.modal"));
  p.w.document.querySelector("#receta-pasos [data-mover='1']").dispatchEvent(new p.w.MouseEvent("click", { bubbles: true }));
  ok(p.w.document.querySelectorAll("#receta-pasos textarea")[1].value.startsWith("Precalentar"), "mover un paso hacia abajo lo reordena");
  // receta nueva
  p.$("detalle-nombre").textContent = "Cupcake de fresa";
  p.$("modal-receta").dispatchEvent(new p.w.Event("show.bs.modal"));
  ok(p.$("receta-version").textContent === "Receta nueva", "un producto sin receta abre el editor en blanco");

  console.log("Producción");
  let r = await abrir("produccion", { sesion: repostero, almacen: p.crudo() });
  const filas = r.w.document.querySelectorAll("#tbodyComandas tr");
  ok(filas.length === 3, "3 comandas por producir (Pendiente y En preparación)", String(filas.length));
  ok(!r.$("tbodyComandas").textContent.includes("PED-20") && !r.$("tbodyComandas").textContent.includes("PED-21"), "los pedidos entregados o en reparto no aparecen");
  const comanda27 = [...filas].find((f) => f.textContent.includes("PED-27")); ok(comanda27 && comanda27.textContent.includes("1 × Pastel de Chocolate"), "muestra los productos de cada comanda");
  r.escribir("fechaComandas", "2026-10-17");
  ok(r.w.document.querySelectorAll("#tbodyComandas tr").length === 1, "filtra comandas por fecha de entrega");
  r.clic(r.$("btnTodasFechas"));
  // registrar producción con insuficiencia
  const abrirProd = (nombre) => r.clic(r.w.document.querySelector(`[data-accion="producir"][data-producto="${nombre}"]`));
  abrirProd("Chocolate Cupcake"); r.escribir("pUnidades", "6");
  ok(r.w.document.querySelectorAll("#tbodyConsumo tr").length === 6 && r.$("avisoConsumo").textContent === "", "vista previa de consumo para 6 cupcakes (media tanda)");
  r.$("formProducir").dispatchEvent(new r.w.Event("submit", { cancelable: true, bubbles: true }));
  const inv = r.w.eval("Inventario");
  ok(Math.abs(inv.existencia("Harina de trigo") - 24.85) < 1e-9 && inv.existencia("Huevos") === 34.5, "descuenta insumos: harina 25→24.85 kg, huevos 36→34.5", inv.existencia("Harina de trigo") + "/" + inv.existencia("Huevos"));
  ok(JSON.parse(r.crudo()["vanabby:produccion"])[0].consumo[0].lote === "L-INI-1", "el historial guarda el lote usado");
  ok(r.w.document.querySelectorAll("#tbodyHistorial tr").length === 1 && r.w.document.body.textContent.includes("6 uds"), "el historial y 'producidas hoy' se actualizan");
  // producir más de lo que alcanza (cacao 3 kg; red velvet usa 0.03/tanda)
  abrirProd("Pastel de Chocolate"); r.escribir("pUnidades", "40");
  ok(r.$("avisoConsumo").textContent.includes("Falta existencia"), "avisa cuando no alcanza algún insumo");
  const antes = inv.existencia("Harina de trigo");
  r.$("formProducir").dispatchEvent(new r.w.Event("submit", { cancelable: true, bubbles: true }));
  ok(r.toasts().some((t) => t.includes("No se puede producir")) && inv.existencia("Harina de trigo") === antes, "no descuenta nada si falta un insumo");
  r.escribir("pUnidades", "1.5"); r.$("formProducir").dispatchEvent(new r.w.Event("submit", { cancelable: true, bubbles: true }));
  ok(r.toasts().some((t) => t.includes("número entero")), "rechaza unidades no enteras");
  r.clic(r.w.document.querySelector('[data-accion="receta"][data-producto="Red Velvet"]'));
  ok(r.$("cuerpoReceta").textContent.includes("Decorar con queso crema") || r.$("tituloReceta").textContent.includes("versión 2"), "ver receta muestra la versión editada", r.$("tituloReceta").textContent);
  r.clic(r.$("btnExportarProduccion"));
  ok(r.w.__descarga === "produccion_y_consumo_vanabby.csv", "exporta producción y consumo a CSV");
  console.log("Errores de script:", [p, r].flatMap((x) => x.errores).join(" | ") || "ninguno");
  resumen();
})();

/* ===== Recetas con pasos, ingredientes y versiones =====
   Las recetas se guardan en el navegador por nombre de producto. Cada vez que cambian se crea
   una versión nueva y queda en el historial. Las usa Productos (editar) y Producción (consultar). */
const Recetas = (() => {
  "use strict";

  /* Catálogo de productos que se piden y se producen (el mismo de Pedidos). */
  const PRODUCTOS = [
    { id: 1, nombre: "Pastel de Chocolate", precio: 350 },
    { id: 2, nombre: "Galletas de Vainilla", precio: 90 },
    { id: 3, nombre: "Red Velvet", precio: 480 },
    { id: 4, nombre: "Chocolate Cupcake", precio: 550 },
    { id: 5, nombre: "Fruit Tarte", precio: 600 },
    { id: 6, nombre: "Cupcake de fresa", precio: 508 },
    { id: 7, nombre: "Cupcake de limón y merengue", precio: 505 },
  ];

  /* Los productos de la pantalla Productos tienen otro nombre en español; comparten receta. */
  const ALIAS = {
    "pastel de terciopelo rojo": "Red Velvet",
    "cupcake de chocolate": "Chocolate Cupcake",
    "tarta de frutas mixtas": "Fruit Tarte",
  };

  const SEMILLA = {
    "Pastel de Chocolate": {
      rendimiento: 1, tiempoMin: 90,
      ingredientes: [["Harina de trigo", 0.4], ["Azúcar refinada", 0.3], ["Mantequilla sin sal", 0.2], ["Huevos", 4], ["Cacao en polvo", 0.1], ["Vainilla", 10]],
      pasos: ["Precalentar el horno a 180 °C y enmantequillar el molde.", "Batir la mantequilla con el azúcar hasta que esté cremosa.", "Agregar los huevos y la vainilla uno a uno.", "Incorporar la harina y el cacao cernidos.", "Hornear 45 minutos y dejar enfriar antes de desmoldar."],
    },
    "Galletas de Vainilla": {
      rendimiento: 24, tiempoMin: 45,
      ingredientes: [["Harina de trigo", 0.5], ["Azúcar refinada", 0.2], ["Mantequilla sin sal", 0.25], ["Huevos", 2], ["Vainilla", 15]],
      pasos: ["Mezclar la mantequilla con el azúcar.", "Agregar los huevos y la vainilla.", "Incorporar la harina y reposar la masa 20 minutos.", "Formar las galletas y hornear a 170 °C por 12 minutos."],
    },
    "Red Velvet": {
      rendimiento: 1, tiempoMin: 100,
      ingredientes: [["Harina de trigo", 0.45], ["Azúcar refinada", 0.35], ["Mantequilla sin sal", 0.2], ["Huevos", 3], ["Cacao en polvo", 0.03], ["Vainilla", 10]],
      pasos: ["Precalentar el horno a 175 °C.", "Cremar la mantequilla con el azúcar y agregar los huevos.", "Incorporar los secos y el colorante.", "Hornear 35 minutos, enfriar y rellenar con queso crema."],
    },
    "Chocolate Cupcake": {
      rendimiento: 12, tiempoMin: 50,
      ingredientes: [["Harina de trigo", 0.3], ["Azúcar refinada", 0.25], ["Mantequilla sin sal", 0.15], ["Huevos", 3], ["Cacao en polvo", 0.08], ["Vainilla", 8]],
      pasos: ["Precalentar el horno a 180 °C y colocar los capacillos.", "Mezclar los ingredientes húmedos y luego los secos.", "Llenar los capacillos a dos tercios.", "Hornear 20 minutos y decorar al enfriar."],
    },
    "Cupcake de fresa": {
      rendimiento: 12, tiempoMin: 55,
      ingredientes: [["Harina de trigo", 0.3], ["Azúcar refinada", 0.22], ["Mantequilla sin sal", 0.15], ["Huevos", 3], ["Fresas", 0.25], ["Queso crema", 0.15], ["Azúcar glass", 0.1], ["Vainilla", 8]],
      pasos: ["Precalentar el horno a 180 °C y preparar 12 capacillos.", "Batir la mantequilla con el azúcar refinada hasta que quede cremosa.", "Agregar los huevos y la vainilla; incorporar harina y fresas picadas.", "Repartir la mezcla en los capacillos sin llenarlos por completo.", "Hornear 20 minutos y dejar enfriar.", "Batir el queso crema con el azúcar glass y decorar los cupcakes fríos."],
    },
    "Cupcake de limón y merengue": {
      rendimiento: 12, tiempoMin: 65,
      ingredientes: [["Harina de trigo", 0.3], ["Azúcar refinada", 0.22], ["Mantequilla sin sal", 0.15], ["Huevos", 4], ["Limones", 0.18], ["Azúcar glass", 0.16], ["Vainilla", 8]],
      pasos: ["Precalentar el horno a 180 °C y preparar 12 capacillos.", "Batir la mantequilla con el azúcar refinada hasta que quede cremosa.", "Agregar 3 huevos, la vainilla y la ralladura de limón.", "Incorporar la harina y el jugo de limón; repartir en los capacillos.", "Hornear 20 minutos y dejar enfriar.", "Batir la clara del huevo restante con el azúcar glass hasta formar un merengue firme.", "Decorar los cupcakes y dorar ligeramente el merengue."],
    },
    "Fruit Tarte": {
      rendimiento: 1, tiempoMin: 70,
      ingredientes: [["Harina de trigo", 0.3], ["Azúcar refinada", 0.15], ["Mantequilla sin sal", 0.2], ["Huevos", 3], ["Vainilla", 10]],
      pasos: ["Preparar la masa quebrada y reposarla en frío.", "Forrar el molde y hornear en blanco 15 minutos.", "Rellenar con crema pastelera.", "Decorar con la fruta de temporada."],
    },
  };

  const MAX_PASOS = 30;
  let recetas = {};

  const clave = (nombre) => {
    const normal = Vanabby.normalizar(nombre);
    return Vanabby.normalizar(ALIAS[normal] ?? nombre);
  };

  const guardar = () => Vanabby.guardar("recetas", recetas);

  function cargar() {
    const guardadas = Vanabby.cargar("recetas", null, (v) => v && typeof v === "object" && !Array.isArray(v));
    recetas = guardadas ? { ...guardadas } : {};
    const hoy = Vanabby.fechaISO();
    let huboCambios = !guardadas;
    for (const [nombre, r] of Object.entries(SEMILLA)) {
      const k = clave(nombre);
      if (recetas[k]) continue;
      recetas[k] = {
        producto: nombre, rendimiento: r.rendimiento, tiempoMin: r.tiempoMin,
        ingredientes: r.ingredientes.map(([insumo, cantidad]) => ({ insumo, cantidad })),
        pasos: [...r.pasos], version: 1,
        historial: [{ version: 1, fecha: hoy, usuario: "Sistema", cambio: "Receta inicial" }],
      };
      huboCambios = true;
    }
    if (huboCambios) guardar();
  }

  const obtener = (nombre) => {
    const r = recetas[clave(nombre)];
    return r ? JSON.parse(JSON.stringify(r)) : null;
  };

  function listarPlantillas() {
    return Object.keys(SEMILLA).map((nombre) => ({ nombre, ...plantilla(nombre) }));
  }

  function plantilla(nombre) {
    const entrada = Object.entries(SEMILLA).find(([nombreBase]) => clave(nombreBase) === clave(nombre));
    if (!entrada) return null;
    const [producto, r] = entrada;
    return {
      producto,
      rendimiento: r.rendimiento,
      tiempoMin: r.tiempoMin,
      ingredientes: r.ingredientes.map(([insumo, cantidad]) => ({ insumo, cantidad })),
      pasos: [...r.pasos],
    };
  }

  /* Devuelve un texto con el primer problema de la receta, o "" si es válida. */
  function validar({ rendimiento, tiempoMin, ingredientes, pasos }) {
    if (!Number.isInteger(Number(rendimiento)) || Number(rendimiento) < 1) return "El rendimiento debe ser un número entero de 1 o más unidades.";
    if (!Number.isFinite(Number(tiempoMin)) || Number(tiempoMin) < 1) return "El tiempo estimado debe ser de 1 minuto o más.";
    if (!ingredientes.length) return "Agrega al menos un ingrediente.";
    const vistos = new Set();
    for (const ing of ingredientes) {
      if (!Inventario.buscar(ing.insumo)) return `El ingrediente "${ing.insumo || "(sin elegir)"}" no existe en el almacén.`;
      if (!Number.isFinite(Number(ing.cantidad)) || Number(ing.cantidad) <= 0) return `La cantidad de "${ing.insumo}" debe ser mayor que 0.`;
      if (vistos.has(Vanabby.normalizar(ing.insumo))) return `El ingrediente "${ing.insumo}" está repetido.`;
      vistos.add(Vanabby.normalizar(ing.insumo));
    }
    if (!pasos.length) return "Escribe al menos un paso de preparación.";
    if (pasos.length > MAX_PASOS) return `Una receta puede tener hasta ${MAX_PASOS} pasos.`;
    return "";
  }

  /* Guarda la receta. Si hay cambios sube la versión y deja constancia en el historial. */
  function guardarReceta(nombre, datos, usuario = "—") {
    const limpios = {
      rendimiento: Number(datos.rendimiento),
      tiempoMin: Number(datos.tiempoMin),
      ingredientes: datos.ingredientes.map((i) => ({ insumo: Inventario.buscar(i.insumo)?.nombre ?? i.insumo, cantidad: Number(i.cantidad) })),
      pasos: datos.pasos.map((p) => String(p).trim()).filter(Boolean),
    };
    const error = validar(limpios);
    if (error) return { ok: false, error };

    const k = clave(nombre);
    const anterior = recetas[k];
    const igual = anterior && JSON.stringify({ r: anterior.rendimiento, t: anterior.tiempoMin, i: anterior.ingredientes, p: anterior.pasos }) ===
      JSON.stringify({ r: limpios.rendimiento, t: limpios.tiempoMin, i: limpios.ingredientes, p: limpios.pasos });
    if (igual) return { ok: true, version: anterior.version, sinCambios: true };

    const version = (anterior?.version ?? 0) + 1;
    recetas[k] = {
      producto: anterior?.producto ?? nombre, ...limpios, version,
      historial: [...(anterior?.historial ?? []), { version, fecha: Vanabby.fechaISO(), usuario, cambio: anterior ? "Receta editada" : "Receta creada" }],
    };
    guardar();
    return { ok: true, version, anterior: anterior?.version ?? 0 };
  }

  /* Ingredientes necesarios para producir cierta cantidad de unidades. */
  function requerimientos(nombre, unidades) {
    const r = recetas[clave(nombre)];
    if (!r) return null;
    const tandas = Number(unidades) / r.rendimiento;
    return r.ingredientes.map((i) => ({
      insumo: i.insumo,
      cantidad: Math.round(i.cantidad * tandas * 10000) / 10000,
      unidad: Inventario.buscar(i.insumo)?.unidad ?? "",
    }));
  }

  cargar();

  return { PRODUCTOS, MAX_PASOS, obtener, listarPlantillas, plantilla, validar, guardarReceta, requerimientos, recargar: cargar };
})();

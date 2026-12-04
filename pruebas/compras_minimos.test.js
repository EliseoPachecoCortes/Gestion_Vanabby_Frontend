const { abrir, ok, resumen } = require("./h");
const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };
(async () => {
  const c = await abrir("compras", { sesion: admin });
  const clases = [...c.w.document.querySelectorAll(".insumo__stock")].map((e) => e.className.match(/badge-(red|orange|green)/)[1]);
  ok(clases.join(",") === "orange,green,red,red,orange", "compras usa el mínimo de cada insumo (mismos colores que antes)", clases.join(","));
  ok(c.errores.length === 0, "compras sin errores", c.errores.join("|"));
  resumen();
})();

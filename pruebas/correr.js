/* Ejecuta todas las pruebas, una por una, y resume el resultado. */
const { readdirSync } = require("fs");
const { spawnSync } = require("child_process");

const archivos = readdirSync(__dirname).filter((f) => f.endsWith(".test.js")).sort();
let fallidas = 0;

for (const archivo of archivos) {
  const r = spawnSync("node", [archivo], { cwd: __dirname, encoding: "utf8", timeout: 120000 });
  const linea = (r.stdout.match(/\d+\/\d+ pruebas correctas/) ?? ["sin resultado"])[0];
  console.log(`${r.status === 0 ? "✓" : "✗"} ${archivo}: ${linea}`);
  if (r.status !== 0) { fallidas++; console.log(r.stdout.split("\n").filter((l) => l.includes("✗")).join("\n")); }
}

console.log(fallidas ? `\n${fallidas} archivo(s) con fallas` : "\nTodas las pruebas pasaron");
process.exit(fallidas ? 1 : 0);

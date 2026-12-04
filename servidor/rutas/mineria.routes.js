const router = require("express").Router();
const mineria = require("../controladores/mineria.controller");

const ruta = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/asociacion", ruta(mineria.asociacion));
router.get("/rfm", ruta(mineria.rfm));
router.get("/pronostico-insumos", ruta(mineria.pronosticoInsumos));
router.get("/anomalias", ruta(mineria.anomalias));

module.exports = router;

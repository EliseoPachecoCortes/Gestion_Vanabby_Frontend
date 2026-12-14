/* ===== Editor de recetas (Productos → Detalle → Editar receta) =====
   Permite registrar ingredientes con cantidad, pasos numerados, tiempo y rendimiento.
   Cada cambio guarda una versión nueva de la receta y deja registro en la bitácora. */
(() => {
    "use strict";

    const { $, escapar } = Vanabby;

    const modal = $("modal-receta");
    const cuerpoIngredientes = $("receta-ingredientes");
    const listaPasos = $("receta-pasos");

    let producto = "";
    
    let versionAbierta = 0;
    let productoId = 0;
    let ingredientes = [];
    let unidades = {};
    let plantillas = [];
    const selectorPlantilla = $("receta-plantilla");

    const buscarInsumo = id =>
        ingredientes.find(i => String(i.ingredienteId) === String(id));

    const unidadDe = id =>
        unidades[buscarInsumo(id)?.unidadMedidaId] ?? "—";


    const opcionesInsumo = (elegido = "") => [
        `<option value="" ${elegido ? "" : "selected"} disabled>Selecciona…</option>`,
        ...ingredientes.map((i) => `<option value="${i.ingredienteId}" ${String(i.ingredienteId) === String(elegido) ? "selected" : ""}>${escapar(i.nombre)}</option>`)
    ].join("");

    function agregarIngrediente(insumo = "", cantidad = "") {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td><select class="form-select form-select-sm" data-campo="insumo" aria-label="Insumo">${opcionesInsumo(insumo)}</select></td>
            <td><input type="number" min="0" step="any" class="form-control form-control-sm" data-campo="cantidad" aria-label="Cantidad" value="${escapar(String(cantidad))}"></td>
            <td data-campo="unidad">${escapar(unidadDe(insumo))}</td>
            <td><button type="button" class="btn btn-sm btn-outline-secondary" data-quitar-ingrediente aria-label="Quitar ingrediente"><i class="bi bi-x-lg" aria-hidden="true"></i></button></td>`;
        cuerpoIngredientes.appendChild(fila);
    }

    function agregarPaso(texto = "") {
        const item = document.createElement("li");

        item.className = "d-flex gap-2 align-items-start";
        item.innerHTML = `
            <span class="badge etiqueta-lila mt-2" data-numero-paso></span>
            <textarea class="form-control form-control-sm" rows="2" maxlength="255" aria-label="Descripción del paso">${escapar(texto)}</textarea>
            <div class="d-grid gap-1">
                <button type="button" class="btn btn-sm btn-outline-secondary" data-mover="-1" aria-label="Subir paso"><i class="bi bi-arrow-up" aria-hidden="true"></i></button>
                <button type="button" class="btn btn-sm btn-outline-secondary" data-mover="1" aria-label="Bajar paso"><i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                <button type="button" class="btn btn-sm btn-outline-secondary" data-quitar-paso aria-label="Quitar paso"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>`;
        listaPasos.appendChild(item);
        numerarPasos();
    }

    function numerarPasos() {
        [...listaPasos.children].forEach((item, i) => {
            item.querySelector("[data-numero-paso]").textContent = i + 1;
        });
    }

    function pintarHistorial(receta) {
        $("receta-historial").innerHTML = receta
            ? [...receta.historial].reverse().map((h) => `<li>Versión ${h.version} · ${escapar(Vanabby.fechaCortaISO(h.fecha))} · ${escapar(h.usuario)} · ${escapar(h.cambio)}</li>`).join("")
            : "<li>Esta receta todavía no se ha guardado.</li>";
    }

    // Al abrir el editor se carga la receta del producto que se estaba viendo.


    modal.addEventListener("show.bs.modal", async () => {
        producto = $("detalle-nombre").textContent.trim();
        productoId = Number($("detalle-nombre").dataset.productoId);
        $("receta-guardar").disabled = true;
        selectorPlantilla.disabled = true;
        selectorPlantilla.replaceChildren(
            new Option("Selecciona una plantilla…", "")
        );
        $("titulo-modal-receta").textContent = `Receta: ${producto}`;

        cuerpoIngredientes.replaceChildren();
        listaPasos.replaceChildren();

        try {
            const [productos, insumos, medidas] = await Promise.all([
                Vanabby.api.get("/produccion"),
                Vanabby.api.get("/produccion/ingredientes"),
                Vanabby.api.get("/catalogos/unidades-medida")
            ]);

            ingredientes = insumos;

            plantillas = productos.filter(p => p.recetaId !== null);

            plantillas.forEach(p => {
                selectorPlantilla.add(
                    new Option(p.nombre, p.productoId)
                );
            });

            selectorPlantilla.disabled = false;
            unidades = Object.fromEntries(
                medidas.map(u => [u.unidadMedidaId, u.simbolo])
            );

            const receta = productos.find(p => p.productoId === productoId);
            if (!receta) throw new Error("Producto no encontrado.");
            $("receta-guardar").disabled = false;
            versionAbierta = receta?.recetaId ?? 0;

            $("receta-version").textContent = versionAbierta
                ? `Receta #${versionAbierta}` : "Receta nueva";

            $("receta-rendimiento").value = receta?.rendimiento ?? 1;
            $("receta-tiempo").value = receta?.tiempoMin ?? 60;

            if (versionAbierta) {
                receta.ingredientes.forEach(i =>
                    agregarIngrediente(i.ingredienteId, i.cantidad));
                receta.pasos.forEach(p => agregarPaso(p));
            } else {
                agregarIngrediente();
                agregarPaso();
            }

            $("receta-historial").textContent = versionAbierta
                ? "Receta consultada desde PostgreSQL."
                : "Esta receta todavía no se ha guardado.";

        } catch (error) {
            Vanabby.toast(error.message, "error");
        }
    });

    selectorPlantilla.addEventListener("change", () => {
        const receta = plantillas.find(
            p => p.productoId === Number(selectorPlantilla.value)
        );

        if (!receta) return;

        $("receta-rendimiento").value = receta.rendimiento;
        $("receta-tiempo").value = receta.tiempoMin;

        cuerpoIngredientes.replaceChildren();
        listaPasos.replaceChildren();

        receta.ingredientes.forEach(i =>
            agregarIngrediente(i.ingredienteId, i.cantidad));

        receta.pasos.forEach(p => agregarPaso(p));
    });

    $("receta-agregar-ingrediente").addEventListener("click", () => agregarIngrediente());
    $("receta-agregar-paso").addEventListener("click", () => {
        if (listaPasos.children.length >= Recetas.MAX_PASOS) {
            return Vanabby.toast(`Una receta puede tener hasta ${Recetas.MAX_PASOS} pasos.`, "error");
        }

        agregarPaso();
    });

    cuerpoIngredientes.addEventListener("change", (evento) => {
        const fila = evento.target.closest("tr");

        if (evento.target.dataset.campo === "insumo" && fila) {
            fila.querySelector("[data-campo='unidad']").textContent = unidadDe(evento.target.value);
        }
    });

    cuerpoIngredientes.addEventListener("click", (evento) => {
        evento.target.closest("[data-quitar-ingrediente]")?.closest("tr").remove();
    });

    listaPasos.addEventListener("click", (evento) => {
        const item = evento.target.closest("li");

        if (!item) return;

        if (evento.target.closest("[data-quitar-paso]")) {
            item.remove();
        }

        const mover = evento.target.closest("[data-mover]");

        if (mover) {
            const destino = Number(mover.dataset.mover) === -1 ? item.previousElementSibling : item.nextElementSibling?.nextElementSibling ?? null;

            if (Number(mover.dataset.mover) === -1 && !destino) return;
            if (Number(mover.dataset.mover) === 1 && !item.nextElementSibling) return;

            listaPasos.insertBefore(item, destino);
        }

        numerarPasos();
    });

    // Guardar: valida, sube la versión si hubo cambios y registra en la bitácora.


    $("receta-guardar").addEventListener("click", async () => {
        const datos = {
            productoId,
            rendimiento: Number($("receta-rendimiento").value),
            tiempoMin: Number($("receta-tiempo").value),
            ingredientes: [...cuerpoIngredientes.children].map(fila => ({
                ingredienteId: Number(fila.querySelector("[data-campo='insumo']").value),
                cantidad: Number(fila.querySelector("[data-campo='cantidad']").value)
            })),
            pasos: [...listaPasos.querySelectorAll("textarea")]
                .map(t => t.value.trim()).filter(Boolean)
        };

        if (datos.rendimiento <= 0 || datos.tiempoMin <= 0 ||
            !datos.ingredientes.length || !datos.pasos.length ||
            datos.ingredientes.some(i => !i.ingredienteId || i.cantidad <= 0)) {
            return Vanabby.toast("Completa correctamente la receta.", "error");
        }

        try {
            await Vanabby.api.post("/recetas", datos);
            Vanabby.toast("Receta guardada correctamente.", "ok");
            Vanabby.cerrarModalBootstrap(modal);
        } catch (error) {
            Vanabby.toast(error.message, "error");
        }
    });

    $("formulario-receta").addEventListener("submit", (evento) => evento.preventDefault());
})();

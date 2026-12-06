/* ===== Editor de recetas (Productos → Detalle → Editar receta) =====
   Permite registrar ingredientes con cantidad, pasos numerados, tiempo y rendimiento.
   Cada cambio guarda una versión nueva de la receta y deja registro en la bitácora. */
(() => {
    "use strict";

    const { $, escapar } = Vanabby;

    const modal = $("modal-receta");
    const cuerpoIngredientes = $("receta-ingredientes");
    const listaPasos = $("receta-pasos");
    const selectorPlantilla = $("receta-plantilla");

    let producto = "";
    let versionAbierta = 0;

    const opcionesInsumo = (elegido = "") => [
        `<option value="" ${elegido ? "" : "selected"} disabled>Selecciona…</option>`,
        ...Inventario.listar().map((i) => `<option value="${escapar(i.nombre)}" ${i.nombre === elegido ? "selected" : ""}>${escapar(i.nombre)}</option>`)
    ].join("");

    function agregarIngrediente(insumo = "", cantidad = "") {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td><select class="form-select form-select-sm" data-campo="insumo" aria-label="Insumo">${opcionesInsumo(insumo)}</select></td>
            <td><input type="number" min="0" step="any" class="form-control form-control-sm" data-campo="cantidad" aria-label="Cantidad" value="${escapar(String(cantidad))}"></td>
            <td data-campo="unidad">${escapar(Inventario.buscar(insumo)?.unidad ?? "—")}</td>
            <td><button type="button" class="btn btn-sm btn-outline-secondary" data-quitar-ingrediente aria-label="Quitar ingrediente"><i class="bi bi-x-lg" aria-hidden="true"></i></button></td>`;
        cuerpoIngredientes.appendChild(fila);
    }

    function agregarPaso(texto = "") {
        const item = document.createElement("li");

        item.className = "d-flex gap-2 align-items-start";
        item.innerHTML = `
            <span class="badge etiqueta-lila mt-2" data-numero-paso></span>
            <textarea class="form-control form-control-sm" rows="2" maxlength="300" aria-label="Descripción del paso">${escapar(texto)}</textarea>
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

    function prepararSelectorPlantillas() {
        selectorPlantilla.innerHTML = [
            `<option value="">Selecciona una plantilla…</option>`,
            ...Recetas.listarPlantillas().map((r) => `<option value="${escapar(r.nombre)}">${escapar(r.nombre)} · ${r.rendimiento} por tanda</option>`)
        ].join("");
    }

    function aplicarPlantilla(nombre) {
        const plantilla = Recetas.plantilla(nombre);

        if (!plantilla) return;

        $("receta-rendimiento").value = plantilla.rendimiento;
        $("receta-tiempo").value = plantilla.tiempoMin;
        cuerpoIngredientes.replaceChildren();
        listaPasos.replaceChildren();
        plantilla.ingredientes.forEach((i) => agregarIngrediente(i.insumo, i.cantidad));
        plantilla.pasos.forEach((p) => agregarPaso(p));
        Vanabby.toast(`Plantilla de ${plantilla.producto} cargada. Guarda la receta para conservar los cambios.`, "ok");
    }

    prepararSelectorPlantillas();
    selectorPlantilla.addEventListener("change", () => aplicarPlantilla(selectorPlantilla.value));

    // Al abrir el editor se carga la receta del producto que se estaba viendo.

    modal.addEventListener("show.bs.modal", () => {
        producto = $("detalle-nombre").textContent.trim();

        const receta = Recetas.obtener(producto);

        versionAbierta = receta?.version ?? 0;
        selectorPlantilla.value = "";

        $("titulo-modal-receta").textContent = `Receta: ${producto}`;
        $("receta-version").textContent = receta ? `Versión ${receta.version}` : "Receta nueva";
        $("receta-rendimiento").value = receta?.rendimiento ?? 1;
        $("receta-tiempo").value = receta?.tiempoMin ?? 60;

        cuerpoIngredientes.replaceChildren();
        listaPasos.replaceChildren();

        (receta?.ingredientes ?? [{ insumo: "", cantidad: "" }]).forEach((i) => agregarIngrediente(i.insumo, i.cantidad));
        (receta?.pasos ?? [""]).forEach((p) => agregarPaso(p));
        pintarHistorial(receta);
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
            fila.querySelector("[data-campo='unidad']").textContent = Inventario.buscar(evento.target.value)?.unidad ?? "—";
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

    $("receta-guardar").addEventListener("click", () => {
        const datos = {
            rendimiento: $("receta-rendimiento").value,
            tiempoMin: $("receta-tiempo").value,
            ingredientes: [...cuerpoIngredientes.children].map((fila) => ({
                insumo: fila.querySelector("[data-campo='insumo']").value,
                cantidad: fila.querySelector("[data-campo='cantidad']").value
            })),
            pasos: [...listaPasos.querySelectorAll("textarea")].map((t) => t.value)
        };

        const sesion = Vanabby.sesion.actual();
        const resultado = Recetas.guardarReceta(producto, datos, sesion?.usuario ?? "—");

        if (!resultado.ok) return Vanabby.toast(resultado.error, "error");

        if (resultado.sinCambios) {
            Vanabby.toast("No hay cambios en la receta.");
        } else {
            Vanabby.auditar(versionAbierta ? "Editar receta" : "Crear receta", {
                modulo: "Productos",
                registro: producto,
                antes: versionAbierta ? `Versión ${versionAbierta}` : "—",
                despues: `Versión ${resultado.version}`
            });
            Vanabby.toast(`Receta de "${producto}" guardada (versión ${resultado.version}).`, "ok");
        }

        Vanabby.cerrarModalBootstrap(modal);
    });

    $("formulario-receta").addEventListener("submit", (evento) => evento.preventDefault());
})();

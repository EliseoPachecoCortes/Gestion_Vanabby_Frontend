(() => {
  "use strict";

  function getControl(form, names) {
    for (const name of names) {
      const control = form.querySelector(`[name="${name}"],#${name}`);
      if (control) return control;
    }
    return null;
  }

  function setStatus(cp, message, error = false) {
    let status = cp.parentElement.querySelector(".cp-status");
    if (!status) {
      status = document.createElement("small");
      status.className = "cp-status";
      status.setAttribute("aria-live", "polite");
      cp.insertAdjacentElement("afterend", status);
    }
    status.textContent = message;
    status.style.color = error ? "var(--app-danger)" : "inherit";
  }

  async function lookup(cp, form) {
    const code = cp.value.trim();
    if (!/^\d{5}$/.test(code)) {
      setStatus(cp, code ? "El CP debe contener 5 dígitos." : "");
      return;
    }

    const requestId = cp._cpRequest = (cp._cpRequest || 0) + 1;
    setStatus(cp, "Consultando código postal...");
    cp.setAttribute("aria-busy", "true");
    try {
      const token = window.Vanabby?.api?.token?.();
      const headers = { Accept: "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const response = await fetch(`/api/catalogos/cp/${encodeURIComponent(code)}`, { headers });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || `Error ${response.status}`);
      if (requestId !== cp._cpRequest || cp.value.trim() !== code) return;
      const locations = Array.isArray(payload) ? payload : payload.localidades || [];
      const unique = [...new Map(locations.map((location) => [
        [location.colonia, location.ciudad, location.estado_geo].join("|"), location
      ])).values()];

      if (!unique.length) {
        setStatus(cp, "No hay localidades guardadas para este CP.", true);
        return;
      }

      const colonia = getControl(form, ["colonia", "envio-colonia"]);
      const city = getControl(form, ["ciudad", "municipio", "envio-ciudad"]);
      const state = getControl(form, ["estado_geo", "estado", "envio-estado"]);
      const uniqueValue = (key) => {
        const values = [...new Set(unique.map((location) => location[key]).filter(Boolean))];
        return values.length === 1 ? values[0] : "";
      };
      const colonias = [...new Set(unique.map((location) => location.colonia).filter(Boolean))];
      const coloniaValor = uniqueValue("colonia");
      const ciudadValor = uniqueValue("ciudad");
      const estadoValor = uniqueValue("estado_geo");
      if (colonia) {
        if (colonia.tagName === "SELECT") {
          const placeholder = colonia.options[0]?.value === "" ? colonia.options[0].cloneNode(true) : null;
          colonia.replaceChildren(...[placeholder, ...colonias.map((value) => new Option(value, value))].filter(Boolean));
          colonia.value = coloniaValor;
        } else {
          const listId = colonia.getAttribute("list");
          const list = listId && [...form.querySelectorAll("datalist")].find((item) => item.id === listId);
          if (list) list.replaceChildren(...colonias.map((value) => new Option(value, value)));
          if (coloniaValor) colonia.value = coloniaValor;
          else if (colonia.value && !colonias.includes(colonia.value)) colonia.value = "";
        }
      }
      if (city && ciudadValor) city.value = ciudadValor;
      if (state && estadoValor) state.value = estadoValor;
      [colonia, city, state].filter(Boolean).forEach((input) => input.dispatchEvent(new Event("input", { bubbles: true })));
      const ambiguousColonia = colonias.length > 1;
      setStatus(cp, ambiguousColonia
        ? "Selecciona la colonia en la lista; ciudad y estado se completaron cuando hubo coincidencia única."
        : "Localidad completada con datos guardados.", ambiguousColonia);
    } catch (error) {
      if (requestId === cp._cpRequest) setStatus(cp, `No se pudo consultar el CP: ${error.message}`, true);
    } finally {
      if (requestId === cp._cpRequest) cp.removeAttribute("aria-busy");
    }
  }

  function init() {
    document.querySelectorAll("input[name='cp'], input[id*='cp' i], input[autocomplete='postal-code']").forEach((cp) => {
      cp.inputMode = "numeric";
      cp.addEventListener("input", () => {
        if (cp.value.length < 5 || !/^\d{5}$/.test(cp.value)) {
          cp._cpRequest = (cp._cpRequest || 0) + 1;
          cp.removeAttribute("aria-busy");
        }
        if (cp.value.length < 5) setStatus(cp, cp.value ? "Completa los 5 dígitos del CP." : "");
        else if (/^\d{5}$/.test(cp.value)) lookup(cp, cp.closest("form") || cp.parentElement);
        else setStatus(cp, "El CP debe contener 5 dígitos.", true);
      });
      cp.addEventListener("blur", () => {
        if (cp.value && cp.value.length !== 5) setStatus(cp, "El CP debe contener 5 dígitos.", true);
      });
      cp.closest("form")?.addEventListener("reset", () => {
        cp._cpRequest = (cp._cpRequest || 0) + 1;
        cp.removeAttribute("aria-busy");
        setTimeout(() => setStatus(cp, ""), 0);
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();

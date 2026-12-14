(() => {
  "use strict";

  const NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]*$/;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MONTOS = /(monto|precio|importe|anticipo|transferido|recibido|conteo|fondo|costo|total)/i;
  const ETIQUETAS = {
    amount: "Debe ser mayor que 0, hasta 99999.99, con máximo 5 enteros y 2 decimales.",
    card: "La tarjeta debe tener 16 dígitos.",
    clabe: "La CLABE debe tener 18 dígitos.",
    date: "Selecciona la fecha de hoy o una fecha posterior.",
    time: "Horario de atención: 10:00 a 15:00 y 16:00 a 21:00.",
    phone: "El teléfono debe tener exactamente 10 dígitos.",
    email: "Escribe un correo válido (usuario@dominio.ext).",
    cp: "El código postal debe tener exactamente 5 dígitos.",
    exterior: "El número exterior debe ser un entero positivo.",
    name: "Usa solo letras, espacios, acentos y ñ."
  };

  const digitsOnly = (value) => /^\d*$/.test(value);
  const formatoPermitido = (kind, value) => {
    if (kind === "amount") return /^\d{0,5}(?:\.\d{0,2})?$/.test(value);
    if (["card", "clabe", "phone", "cp", "exterior"].includes(kind)) return digitsOnly(value);
    if (kind === "name") return NOMBRE.test(value);
    return true;
  };
  const getText = (element) => [
    element.id, element.name, element.placeholder, element.getAttribute("aria-label"),
    Array.from(element.labels || []).map(label => label.textContent).join(" ")
  ].filter(Boolean).join(" ");

  function kindOf(element) {
    if (element.tagName === "SELECT") return "";
    if (element.type === "search" || /buscar|b[uú]squeda|filtro|search/i.test(`${element.id} ${element.name}`)) return "";
    const text = getText(element);
    if (/clabe/i.test(text)) return "clabe";
    if (/tarjeta/i.test(text) && /numero|número|card|tarjeta/i.test(text)) return "card";
    if (element.type === "date") return "date";
    if (element.type === "time" && (/pedido|inpHora/i.test(text))) return "time";
    if (element.type === "email" || /correo|email/i.test(text)) return "email";
    if (element.type === "tel" || /tel[eé]fono|phone/i.test(text)) return "phone";
    if (/(^|[^a-z])cp([^a-z]|$)|c[oó]digo postal/i.test(text)) return "cp";
    if (/num(?:ero|ext|ero exterior)|n[uú]mero exterior/i.test(text)) return "exterior";
    if (MONTOS.test(text)) return "amount";
    if (/(nombre|apellido|titular|ciudad|estado)/i.test(text)) return "name";
    return "";
  }

  function messageElement(element) {
    let message = element._validationMessage ||
      [...(element.parentElement?.children || [])].find((item) => item.classList.contains("error-msg"));
    if (!message) {
      message = document.createElement("small");
      message.className = "error-msg";
      message.setAttribute("aria-live", "polite");
      const inputGroup = element.closest(".input-group");
      (inputGroup || element).insertAdjacentElement("afterend", message);
    }
    if (!message.id) message.id = `${element.id || element.name || "campo"}-error`;
    if (!message.hasAttribute("aria-live")) message.setAttribute("aria-live", "polite");
    element._validationMessage = message;
    const describedBy = element.getAttribute("aria-describedby");
    element.setAttribute("aria-describedby", [describedBy, message.id].filter(Boolean).join(" "));
    return message;
  }

  function addRequiredMark(element) {
    const id = element.id;
    let label = id ? [...document.querySelectorAll("label[for]")].find((item) => item.htmlFor === id) : null;
    if (!label) label = element.closest("label");
    if (!label) {
      if (!element.id) element.id = element.name || `campo-obligatorio-${Math.random().toString(36).slice(2, 8)}`;
      label = document.createElement("label");
      label.htmlFor = element.id;
      label.className = "global-generated-label";
      label.textContent = element.getAttribute("aria-label") || element.placeholder || element.name || "Campo";
      element.parentNode.insertBefore(label, element);
    }
    if (!label.querySelector(".req")) {
      const required = document.createElement("span");
      required.className = "req";
      required.textContent = "*";
      required.setAttribute("aria-hidden", "true");
      label.append(document.createTextNode(" ("));
      label.append(required);
      label.append(document.createTextNode(")"));
    }
  }

  function validate(element, final = false) {
    if (element.disabled || element.readOnly) return "";
    const kind = element._validationKind || kindOf(element);
    const value = element.value.trim();
    let error = "";

    if (!value) {
      if (element.required && final) error = "Este campo es obligatorio.";
    } else if (kind === "amount") {
      const validFormat = /^\d{1,5}(?:\.\d{1,2})?$/.test(value);
      const number = Number(value);
      if (!validFormat || !Number.isFinite(number) || number <= 0 || number > 99999.99) error = ETIQUETAS.amount;
    } else if (kind === "card" || kind === "clabe") {
      const length = kind === "card" ? 16 : 18;
      const difference = length - value.length;
      if (!digitsOnly(value)) error = kind === "card" ? ETIQUETAS.card : ETIQUETAS.clabe;
      else if (difference > 0) error = `Faltan ${difference} dígitos.`;
      else if (difference < 0) {
        const excess = Math.abs(difference);
        error = `Sobran ${excess} dígito${excess === 1 ? "" : "s"}.`;
      }
    } else if (kind === "date") {
      const today = localToday();
      if (element.dataset.fechaHistorica !== "true" && value < today) error = ETIQUETAS.date;
    } else if (kind === "time") {
      if (!((value >= "10:00" && value <= "15:00") || (value >= "16:00" && value <= "21:00"))) error = ETIQUETAS.time;
    } else if (kind === "phone") {
      if (!/^\d{10}$/.test(value)) error = ETIQUETAS.phone;
    } else if (kind === "email") {
      if (!EMAIL.test(value)) error = ETIQUETAS.email;
    } else if (kind === "cp") {
      if (!/^\d{5}$/.test(value)) error = ETIQUETAS.cp;
    } else if (kind === "exterior") {
      const number = Number(value);
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number <= 0) error = ETIQUETAS.exterior;
    } else if (kind === "name" && !NOMBRE.test(value)) {
      error = ETIQUETAS.name;
    }

    const message = messageElement(element);
    message.textContent = error;
    element.setAttribute("aria-invalid", error ? "true" : "false");
    return error;
  }

  function showInvalidAttempt(element, kind) {
    const messages = {
      amount: ETIQUETAS.amount,
      card: ETIQUETAS.card,
      clabe: ETIQUETAS.clabe,
      phone: ETIQUETAS.phone,
      cp: ETIQUETAS.cp,
      exterior: ETIQUETAS.exterior,
      name: ETIQUETAS.name
    };
    const message = messageElement(element);
    message.textContent = messages[kind] || "Este carácter no está permitido.";
    element.setAttribute("aria-invalid", "true");
  }

  function localToday() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function setupControl(element) {
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(element.tagName)) return;
    if (["button", "submit", "reset", "checkbox", "radio", "file", "hidden"].includes(element.type)) return;
    if (element._globalValidationReady) return;
    element._globalValidationReady = true;
    const kind = kindOf(element);
    element._validationKind = kind;
    element._lastValidValue = formatoPermitido(kind, element.value) ? element.value : "";
    if (kind) messageElement(element);
    if (element.required) addRequiredMark(element);
    if (element.type === "date" && element.dataset.fechaHistorica !== "true") {
      element.min = localToday();
      element.addEventListener("focus", () => { element.min = localToday(); });
    }
    element.addEventListener("focus", () => {
      if (formatoPermitido(kind, element.value)) element._lastValidValue = element.value;
    });
    if (kind === "time") {
      element.min = "10:00";
      element.max = "21:00";
    }
    if (["card", "clabe", "phone", "cp", "exterior"].includes(kind)) element.inputMode = "numeric";
    element.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.key?.length !== 1) return;
      if (["card", "clabe", "phone", "cp", "exterior"].includes(kind) && !/\d/.test(event.key)) {
        event.preventDefault();
        showInvalidAttempt(element, kind);
      }
      else if (kind === "amount") {
        const proposed = `${element.value.slice(0, element.selectionStart)}${event.key}${element.value.slice(element.selectionEnd)}`;
        if (!/^\d{0,5}(?:\.\d{0,2})?$/.test(proposed)) {
          event.preventDefault();
          showInvalidAttempt(element, kind);
        }
      }
      else if (kind === "name" && !NOMBRE.test(event.key)) {
        event.preventDefault();
        showInvalidAttempt(element, kind);
      }
    });
    element.addEventListener("beforeinput", (event) => {
      if (!event.data || event.inputType.startsWith("delete")) return;
      const proposed = `${element.value.slice(0, element.selectionStart)}${event.data}${element.value.slice(element.selectionEnd)}`;
      const allowed = kind === "amount"
        ? /^\d{0,5}(?:\.\d{0,2})?$/.test(proposed)
        : ["card", "clabe", "phone", "cp", "exterior"].includes(kind)
          ? /^\d*$/.test(event.data)
          : kind === "name" ? [...event.data].every((character) => NOMBRE.test(character)) : true;
      if (!allowed) {
        event.preventDefault();
        showInvalidAttempt(element, kind);
      }
    });
    element.addEventListener("paste", (event) => {
      if (!["amount", "card", "clabe", "phone", "cp", "exterior", "name"].includes(kind)) return;
      const pasted = event.clipboardData?.getData("text") || "";
      const proposed = `${element.value.slice(0, element.selectionStart)}${pasted}${element.value.slice(element.selectionEnd)}`;
      const allowed = kind === "amount"
        ? /^\d{1,5}(?:\.\d{0,2})?$/.test(proposed)
        : ["card", "clabe", "phone", "cp", "exterior"].includes(kind)
          ? /^\d*$/.test(pasted)
          : [...pasted].every((character) => NOMBRE.test(character));
      if (!allowed) {
        event.preventDefault();
        showInvalidAttempt(element, kind);
      }
    });
    element.addEventListener("input", () => {
      if (!formatoPermitido(kind, element.value) && element.dataset.strictInput === "true") {
        element.value = element._lastValidValue;
        showInvalidAttempt(element, kind);
        return;
      }
      if (formatoPermitido(kind, element.value)) element._lastValidValue = element.value;
      validate(element);
    });
    element.addEventListener("blur", () => validate(element, true));
  }

  function tooltipText(button) {
    const dataTooltip = button.getAttribute("data-tooltip");
    if (dataTooltip) return dataTooltip.trim();
    const accessible = button.getAttribute("aria-label") || button.title || "";
    const text = button.innerText?.trim() || button.textContent?.trim() || button.value || accessible;
    const compact = text.replace(/\s+/g, " ");
    const label = compact || accessible || button.id || "Acción";
    const context = `${label} ${accessible} ${button.id} ${button.className}`;
    if (button.closest(".pagination")) {
      if (/anterior/i.test(context)) return "Ir a la página anterior.";
      if (/siguiente/i.test(context)) return "Ir a la página siguiente.";
      const page = accessible.match(/p[aá]gina\s+(\d+)/i) || label.match(/\d+/);
      if (page) return `Ir a la página ${page[1] || page[0]}.`;
    }
    if (/^(×|x)$/i.test(label) || button.matches("[data-bs-dismiss='modal'],[data-close]") || /cerrar|close/i.test(context)) {
      return "Cerrar esta ventana.";
    }
    if (/limpiar|restablecer|clear/i.test(context)) return "Quitar los filtros y criterios de búsqueda.";
    if (/cancelar/i.test(context)) return "Cancelar y salir sin guardar.";
    if (/volver|regresar|back/i.test(context)) return "Volver a la pantalla anterior.";
    if (/eliminar|borrar|desactivar/i.test(context)) return `${label}: eliminar o desactivar este registro.`;
    if (/guardar|confirmar|registrar|crear/i.test(context)) return `${label}: guardar los cambios.`;
    if (/editar|modificar/i.test(context)) return `${label}: editar este registro.`;
    if (/descargar|imprimir/i.test(context)) return `${label}: generar o descargar el comprobante.`;
    if (/ticket|comprobante|detalle|ver/i.test(context)) return `${label}: consultar la información o el comprobante.`;
    if (/filtrar|buscar/i.test(context)) return `${label}: aplicar los criterios de búsqueda.`;
    if (/10|30|100/.test(context)) return `${label}: cambiar registros por página.`;
    if (accessible.length > 14) return accessible.trim();
    return `${label}: ejecutar esta acción.`;
  }

  function setupButton(button) {
    if (!button.matches("button, input[type='button'], input[type='submit'], a[role='button']")) return;
    if (button._globalTooltipReady) return;
    button._globalTooltipReady = true;
    const text = tooltipText(button);
    if (!button.hasAttribute("data-tooltip")) button.setAttribute("data-tooltip", text);
    button.title = button.getAttribute("data-tooltip");
    if (/cancelar|eliminar|borrar|desactivar/i.test(text)) button.dataset.actionTone = "danger";
    else if (/guardar|confirmar|registrar|crear/i.test(text)) button.dataset.actionTone = "success";
  }

  function setupPaginationControl(control) {
    if (!/pagina/i.test(`${control.id} ${control.name}`) || control._globalTooltipReady) return;
    control._globalTooltipReady = true;
    control.dataset.tooltip = "Cambiar los registros mostrados por página: 10, 30 o 100.";
    control.title = control.dataset.tooltip;
  }

  function setupTable(table) {
    if (table.closest(".global-table-scroll, .table-responsive")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "global-table-scroll";
    table.parentNode.insertBefore(wrapper, table);
    wrapper.append(table);
  }

  function prepare(root = document) {
    root.querySelectorAll("input,select,textarea").forEach(setupControl);
    root.querySelectorAll("button,input[type='button'],input[type='submit'],a[role='button']").forEach(setupButton);
    root.querySelectorAll("select").forEach(setupPaginationControl);
    root.querySelectorAll("table").forEach(setupTable);
  }

  function positionTooltip(element, tooltip) {
    const rect = element.getBoundingClientRect();
    const halfWidth = Math.min(144, (window.innerWidth - 16) / 2);
    const x = Math.max(halfWidth + 8, Math.min(window.innerWidth - halfWidth - 8, rect.left + rect.width / 2));
    const y = rect.bottom + 8 + 40 < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - 40);
    tooltip.style.setProperty("--tooltip-x", `${x}px`);
    tooltip.style.setProperty("--tooltip-y", `${y}px`);
  }

  function init() {
    prepare();
    document.addEventListener("submit", (event) => {
      const controls = [...event.target.querySelectorAll("input,select,textarea")];
      const errors = controls.map((control) => validate(control, true)).filter(Boolean);
      if (errors.length) {
        event.preventDefault();
        event.target.querySelector('[aria-invalid="true"]')?.focus();
      }
    }, true);
    document.addEventListener("pointerover", (event) => {
      const button = event.target.closest("[data-tooltip]");
      if (!button || button._activeTooltip) return;
      const tooltip = document.createElement("span");
      tooltip.className = "global-tooltip";
      tooltip.textContent = button.dataset.tooltip;
      document.body.append(tooltip);
      positionTooltip(button, tooltip);
      button._activeTooltip = tooltip;
    });
    document.addEventListener("pointerout", (event) => {
      const button = event.target.closest("[data-tooltip]");
      if (button && !button.contains(event.relatedTarget)) {
        button._activeTooltip?.remove();
        button._activeTooltip = null;
      }
    });
    document.addEventListener("focusin", (event) => {
      const button = event.target.closest("[data-tooltip]");
      if (!button || button._activeTooltip) return;
      const tooltip = document.createElement("span");
      tooltip.className = "global-tooltip";
      tooltip.textContent = button.dataset.tooltip;
      document.body.append(tooltip);
      positionTooltip(button, tooltip);
      button._activeTooltip = tooltip;
    });
    document.addEventListener("focusout", (event) => {
      const button = event.target.closest("[data-tooltip]");
      if (button) {
        button._activeTooltip?.remove();
        button._activeTooltip = null;
      }
    });
    new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches("table,button,input,select,textarea,a[role='button']")) prepare(node.parentNode || document);
          else prepare(node);
        }
      }));
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();

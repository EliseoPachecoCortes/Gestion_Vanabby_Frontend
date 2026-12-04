/* ===== Usuarios, roles y permisos (solo Administrador) ===== */
(() => {
  "use strict";

  const { $, escapar, normalizar } = Vanabby;

  const ROLES = Object.keys(Vanabby.MODULOS_POR_ROL);
  const ETIQUETAS_MODULO = {
    productos: "Productos", clientes: "Clientes", pagos: "Pagos", envios: "Envíos", almacen: "Almacén",
    compras: "Compras", monitoreo: "Monitoreo", pedidos: "Pedidos", produccion: "Producción", usuarios: "Usuarios",
  };
  const CLASE_ESTADO = { Activo: "badge-green", Bloqueado: "badge-red", Inactivo: "badge-orange" };
  const PATRON_USUARIO = /^[a-z0-9_.-]{3,20}$/i;
  const LARGO_MINIMO_CLAVE = 4;

  let usuarios = Vanabby.usuarios.listar();
  let editandoId = null;

  const sesion = () => Vanabby.sesion.actual();
  const estadoDe = (u) => (!u.activo ? "Inactivo" : u.bloqueado ? "Bloqueado" : "Activo");
  const persistir = () => Vanabby.usuarios.guardar(usuarios);

  /* ---------- Tabla ---------- */

  function filtrados() {
    const texto = normalizar($("buscarUsuario").value);
    const estado = $("filtroEstadoUsuario").value;
    return usuarios.filter((u) =>
      (!texto || normalizar(`${u.usuario} ${u.nombre} ${u.rol}`).includes(texto)) &&
      (!estado || estadoDe(u) === estado));
  }

  function pintarTabla() {
    const lista = filtrados();
    const yo = sesion()?.usuario;
    $("tbodyUsuarios").innerHTML = lista.map((u) => {
      const estado = estadoDe(u);
      const esYo = u.usuario === yo;
      const bloqueo = u.bloqueado ? `<span class="usr-motivo">${escapar(u.motivo || "Bloqueada")}</span>` : "";
      return `
        <tr class="${esYo ? "fila-actual" : ""}">
          <td><span class="usr-id">${escapar(u.usuario)}</span>${esYo ? '<span class="usr-motivo">Tu cuenta</span>' : ""}</td>
          <td>${escapar(u.nombre)}</td>
          <td>${escapar(u.rol)}</td>
          <td><span class="badge ${CLASE_ESTADO[estado]}">${estado}</span>${bloqueo}</td>
          <td class="acciones">
            <button class="btn-icon" data-accion="editar" data-id="${u.id}" title="Editar" aria-label="Editar ${escapar(u.usuario)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
            ${u.bloqueado ? `<button class="btn-icon" data-accion="desbloquear" data-id="${u.id}" title="Desbloquear" aria-label="Desbloquear ${escapar(u.usuario)}"><i class="bi bi-unlock" aria-hidden="true"></i></button>` : ""}
            ${esYo ? "" : `<button class="btn-icon" data-accion="alternar" data-id="${u.id}" title="${u.activo ? "Desactivar" : "Activar"}" aria-label="${u.activo ? "Desactivar" : "Activar"} ${escapar(u.usuario)}"><i class="bi ${u.activo ? "bi-person-x" : "bi-person-check"}" aria-hidden="true"></i></button>`}
          </td>
        </tr>`;
    }).join("") || `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Sin resultados.</td></tr>`;

    $("contadorUsuarios").textContent = usuarios.length;
    $("pieUsuarios").textContent = `Mostrando ${lista.length} de ${usuarios.length} usuarios`;
  }

  function pintarPermisos() {
    $("tbodyPermisos").innerHTML = ROLES.map((rol) => `
      <tr><td><strong>${escapar(rol)}</strong></td>
      <td>${Vanabby.MODULOS_POR_ROL[rol].map((m) => escapar(ETIQUETAS_MODULO[m] ?? m)).join(", ")}</td></tr>`).join("");
  }

  /* ---------- Formulario ---------- */

  function abrirFormulario(usuario = null) {
    editandoId = usuario?.id ?? null;
    $("formUsuario").reset();
    $("uRol").innerHTML = ROLES.map((r) => `<option>${escapar(r)}</option>`).join("");
    $("tituloUsuario").textContent = usuario ? "Editar usuario" : "Nuevo usuario";
    $("uUsuario").readOnly = Boolean(usuario);
    if (usuario) {
      $("uUsuario").value = usuario.usuario;
      $("uNombre").value = usuario.nombre;
      $("uRol").value = usuario.rol;
    }
    $("uRol").disabled = Boolean(usuario && usuario.usuario === sesion()?.usuario);
    $("etiquetaClave").textContent = usuario ? "Nueva contraseña (opcional)" : "Contraseña";
    $("ayudaClave").textContent = usuario ? "Déjala vacía para conservar la contraseña actual." : "";
    Vanabby.abrirModal("modalUsuario");
  }

  const administradoresActivos = (excluirId = null) =>
    usuarios.filter((u) => u.rol === "Administrador" && u.activo && u.id !== excluirId).length;

  function validar(datos) {
    if (!editandoId) {
      if (!PATRON_USUARIO.test(datos.usuario)) return "El usuario debe tener de 3 a 20 letras, números, punto, guion o guion bajo.";
      if (usuarios.some((u) => normalizar(u.usuario) === normalizar(datos.usuario))) return "Ya existe un usuario con ese nombre.";
    }
    if (datos.nombre.length < 3) return "Escribe el nombre completo.";
    if (!ROLES.includes(datos.rol)) return "Selecciona un rol.";
    if (!editandoId && datos.clave.length < LARGO_MINIMO_CLAVE) return `La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`;
    if (editandoId && datos.clave && datos.clave.length < LARGO_MINIMO_CLAVE) return `La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`;
    return "";
  }

  $("formUsuario").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const datos = {
      usuario: $("uUsuario").value.trim(),
      nombre: $("uNombre").value.trim().replace(/\s+/g, " "),
      rol: $("uRol").value,
      clave: $("uClave").value,
    };
    const error = validar(datos);
    if (error) return Vanabby.toast(error, "error");

    if (editandoId) {
      const u = usuarios.find((x) => x.id === editandoId);
      const rolAnterior = u.rol;
      u.nombre = datos.nombre;
      u.rol = datos.rol;
      if (datos.clave) u.hash = Vanabby.usuarios.hashClave(u.usuario, datos.clave);
      persistir();
      Vanabby.auditar("Editar usuario", {
        modulo: "Usuarios", registro: u.usuario, antes: rolAnterior, despues: u.rol,
        sensible: rolAnterior !== u.rol || Boolean(datos.clave),
        titulo: rolAnterior !== u.rol ? "Cambio de rol de un usuario" : datos.clave ? "Cambio de contraseña" : "Edición de usuario",
      });
      Vanabby.toast(`Usuario "${u.usuario}" actualizado.`, "ok");
    } else {
      const id = Math.max(0, ...usuarios.map((x) => x.id)) + 1;
      usuarios.push({
        id, usuario: datos.usuario, nombre: datos.nombre, rol: datos.rol,
        hash: Vanabby.usuarios.hashClave(datos.usuario, datos.clave),
        activo: true, bloqueado: false, intentos: 0, motivo: "", fechaBloqueo: "",
      });
      persistir();
      Vanabby.auditar("Crear usuario", { modulo: "Usuarios", registro: datos.usuario, antes: "—", despues: datos.rol });
      Vanabby.toast(`Usuario "${datos.usuario}" creado con el rol ${datos.rol}.`, "ok");
    }

    Vanabby.cerrarModal("modalUsuario");
    pintarTabla();
  });

  /* ---------- Acciones de la tabla ---------- */

  $("tbodyUsuarios").addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;
    const u = usuarios.find((x) => x.id === Number(boton.dataset.id));
    if (!u) return;

    if (boton.dataset.accion === "editar") return abrirFormulario(u);

    if (boton.dataset.accion === "desbloquear") {
      if (!confirm(`¿Desbloquear la cuenta de "${u.usuario}"?`)) return;
      u.bloqueado = false;
      u.intentos = 0;
      u.motivo = "";
      u.fechaBloqueo = "";
      persistir();
      Vanabby.auditar("Desbloqueo de cuenta", {
        modulo: "Usuarios", registro: u.usuario, antes: "Bloqueada", despues: "Activa", sensible: true,
        titulo: "Desbloqueo de cuenta por el Administrador",
      });
      Vanabby.toast(`La cuenta de "${u.usuario}" fue desbloqueada.`, "ok");
      return pintarTabla();
    }

    if (boton.dataset.accion === "alternar") {
      if (u.activo && u.rol === "Administrador" && administradoresActivos(u.id) === 0) {
        return Vanabby.toast("Debe quedar al menos un Administrador activo.", "error");
      }
      if (u.activo && !confirm(`¿Desactivar a "${u.usuario}"? Ya no podrá iniciar sesión.`)) return;
      u.activo = !u.activo;
      persistir();
      Vanabby.auditar(u.activo ? "Activar usuario" : "Desactivar usuario", {
        modulo: "Usuarios", registro: u.usuario, antes: u.activo ? "Inactivo" : "Activo", despues: u.activo ? "Activo" : "Inactivo", sensible: !u.activo,
      });
      Vanabby.toast(`Usuario "${u.usuario}" ${u.activo ? "activado" : "desactivado"}.`, "ok");
      pintarTabla();
    }
  });

  $("btnNuevoUsuario").addEventListener("click", () => abrirFormulario());
  $("buscarUsuario").addEventListener("input", pintarTabla);
  $("filtroEstadoUsuario").addEventListener("change", pintarTabla);

  Vanabby.bloquearEnvios($("formUsuario"));
  pintarTabla();
  pintarPermisos();
})();

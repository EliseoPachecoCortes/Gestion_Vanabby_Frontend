(() => {
  "use strict";

  const { $, escapar, normalizar } = Vanabby;

  let usuarios = [];
  let roles = [];
  let editandoId = null;

  const estadoDe = (u) =>
    !u.activo ? "Inactivo" : u.bloqueado ? "Bloqueado" : "Activo";

  const clases = {
    Activo: "badge-green",
    Bloqueado: "badge-red",
    Inactivo: "badge-orange"
  };

  const permisos = {
    gestionar_clientes: "Clientes",
    gestionar_productos: "Productos",
    gestionar_pedidos: "Pedidos",
    gestionar_pagos: "Pagos",
    gestionar_almacen: "Almacén",
    gestionar_compras: "Compras",
    gestionar_envios: "Envíos",
    gestionar_monitoreo: "Monitoreo",
    gestionar_empleados: "Usuarios"
  };

  const P = Vanabby.paginacion;
  const paginadoUsuarios = { pagina: 1, porPagina: P.INICIAL };

  function pintarTabla() {
    const texto = normalizar($("buscarUsuario").value);
    const estado = $("filtroEstadoUsuario").value;
    const yo = Vanabby.sesion.actual()?.usuario;

    const lista = usuarios.filter(u =>
      (!texto || normalizar(
        `${u.usuario} ${u.nombre} ${u.rol}`
      ).includes(texto)) &&
      (!estado || estadoDe(u) === estado)
    );

    const respuesta = P.paginarLista(lista, paginadoUsuarios);
    paginadoUsuarios.pagina = respuesta.pagina;

    P.pintarPaginador($("paginador-usuarios"), respuesta, numero => {
      paginadoUsuarios.pagina = numero;
      pintarTabla();
    });

    $("tbodyUsuarios").innerHTML = respuesta.datos.map(u => `
      <tr class="${u.usuario === yo ? "fila-actual" : ""}">
        <td>
          <span class="usr-id">${escapar(u.usuario)}</span>
          ${u.usuario === yo ? '<span class="usr-motivo">Tu cuenta</span>' : ""}
        </td>
        <td>${escapar(u.nombre)}</td>
        <td>${escapar(u.rol)}</td>
        <td>
          <span class="badge ${clases[estadoDe(u)]}">${estadoDe(u)}</span>
          ${u.bloqueado ? `<span class="usr-motivo">${escapar(u.motivo || "Bloqueada")}</span>` : ""}
        </td>
        <td class="acciones">
          <button class="btn-icon" data-accion="editar" data-id="${u.id}" title="Editar">
            <i class="bi bi-pencil"></i>
          </button>
          ${u.bloqueado ? `
            <button class="btn-icon" data-accion="desbloquear" data-id="${u.id}" title="Desbloquear">
              <i class="bi bi-unlock"></i>
            </button>` : ""}
          ${u.usuario !== yo ? `
            <button class="btn-icon" data-accion="alternar" data-id="${u.id}" title="${u.activo ? "Desactivar" : "Activar"}">
              <i class="bi ${u.activo ? "bi-person-x" : "bi-person-check"}"></i>
            </button>` : ""}
        </td>
      </tr>
    `).join("") || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Sin resultados.</td></tr>';

    $("contadorUsuarios").textContent = usuarios.length;
    $("pieUsuarios").textContent =
      `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} usuarios`;
  }

  function pintarPermisos() {
    $("tbodyPermisos").innerHTML = roles.map(r => `
      <tr>
        <td><strong>${escapar(r.nombre)}</strong></td>
        <td>${r.permisos.map(p => escapar(permisos[p] ?? p)).join(", ") || "Sin permisos asignados"}</td>
      </tr>
    `).join("");
  }

  async function cargarUsuarios() {
    try {
      [usuarios, roles] = await Promise.all([
        Vanabby.api.get("/usuarios"),
        Vanabby.api.get("/usuarios/roles")
      ]);

      pintarTabla();
      pintarPermisos();
      $("btnNuevoUsuario").disabled = false;

    } catch (error) {
      console.error(error);
      Vanabby.toast(error.message, "error");
    }
  }

  function abrirFormulario(u = null) {
    editandoId = u?.id ?? null;

    $("formUsuario").reset();

    $("uRol").innerHTML = roles.map(r =>
      `<option value="${r.id}">${escapar(r.nombre)}</option>`
    ).join("");

    $("tituloUsuario").textContent =
      u ? "Editar usuario" : "Nuevo usuario";

    $("uUsuario").readOnly = Boolean(u);
    $("uRol").disabled = Boolean(
      u && u.usuario === Vanabby.sesion.actual()?.usuario
    );

    $("uUsuario").value = u?.usuario ?? "";
    $("uNombre").value = u?.nombres ?? "";
    $("uPaterno").value = u?.apPaterno ?? "";
    $("uMaterno").value = u?.apMaterno ?? "";
    $("uRol").value = u?.rolId ?? 4;

    $("etiquetaClave").textContent =
      u ? "Nueva contraseña (opcional)" : "Contraseña";

    $("ayudaClave").textContent =
      u ? "Déjala vacía para conservar la contraseña actual." : "";

    Vanabby.abrirModal("modalUsuario");
  }

  $("formUsuario").addEventListener("submit", async evento => {
    evento.preventDefault();

    const datos = {
      usuario: $("uUsuario").value.trim(),
      nombre: $("uNombre").value.trim(),
      apPaterno: $("uPaterno").value.trim(),
      apMaterno: $("uMaterno").value.trim(),
      rolId: Number($("uRol").value),
      clave: $("uClave").value
    };

    if (!/^[a-z0-9_.-]{3,20}$/i.test(datos.usuario))
      return Vanabby.toast("Nombre de usuario incorrecto.", "error");

    if (datos.nombre.length < 3)
      return Vanabby.toast("Escribe el nombre.", "error");

    if ((!editandoId || datos.clave) && datos.clave.length < 4)
      return Vanabby.toast("La contraseña debe tener al menos 4 caracteres.", "error");

    const boton = $("formUsuario").querySelector('[type="submit"]');
    boton.disabled = true;

    try {
      if (editandoId) {
        await Vanabby.api.put(`/usuarios/${editandoId}`, datos);
        Vanabby.toast("Usuario actualizado.", "ok");
      } else {
        await Vanabby.api.post("/usuarios", datos);
        Vanabby.toast("Usuario registrado.", "ok");
      }

      Vanabby.cerrarModal("modalUsuario");
      await cargarUsuarios();

    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });

  $("tbodyUsuarios").addEventListener("click", async evento => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton || boton.disabled) return;

    const u = usuarios.find(x => x.id === Number(boton.dataset.id));
    if (!u) return;

    if (boton.dataset.accion === "editar")
      return abrirFormulario(u);

    boton.disabled = true;

    try {
      if (boton.dataset.accion === "desbloquear") {
        if (!confirm(`¿Desbloquear a "${u.usuario}"?`)) return;

        await Vanabby.api.post(`/usuarios/${u.id}/desbloquear`);
        Vanabby.toast("Usuario desbloqueado.", "ok");
      }

      if (boton.dataset.accion === "alternar") {
        if (u.activo && !confirm(`¿Desactivar a "${u.usuario}"?`))
          return;

        await Vanabby.api.patch(`/usuarios/${u.id}/estado`, {
          activo: !u.activo
        });

        Vanabby.toast(
          u.activo ? "Usuario desactivado." : "Usuario activado.",
          "ok"
        );
      }

      await cargarUsuarios();

    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });

  $("btnNuevoUsuario").addEventListener("click", () => abrirFormulario());
  function filtrarUsuariosDesdeInicio() {
    paginadoUsuarios.pagina = 1;
    pintarTabla();
  }

  $("buscarUsuario").addEventListener("input", filtrarUsuariosDesdeInicio);
  $("filtroEstadoUsuario").addEventListener("change", filtrarUsuariosDesdeInicio);

  $("por-pagina-usuarios").addEventListener("change", e => {
    paginadoUsuarios.porPagina = P.porPaginaValido(e.target.value);
    filtrarUsuariosDesdeInicio();
  });

  Vanabby.bloquearEnvios($("formUsuario"));

  $("btnNuevoUsuario").disabled = true;

  cargarUsuarios();
})();

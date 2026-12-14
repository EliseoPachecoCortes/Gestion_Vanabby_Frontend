package productos.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import productos.Consultar;
import empleados.Token;
import usuarios.Autorizacion;
import productos.DatosProducto;
import productos.Registrar;
import productos.Validaciones;

public class CatalogoServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            boolean incluirInactivos = "true".equals(peticion.getParameter("inactivos"));

            if (incluirInactivos) {
                int empleado = Token.identificar(peticion.getHeader("Authorization"));

                if (empleado <= 0) {
                    JsonHttp.mensaje(respuesta, 401, "Sesion no valida");
                    return;
                }

                if (!Autorizacion.puedeGestionarProductos(empleado)) {
                    JsonHttp.mensaje(respuesta, 403, "No tiene permiso para consultar productos inactivos");
                    return;
                }
            }

            if (peticion.getParameter("pagina") != null) {
                JsonHttp.responder(respuesta, 200, Consultar.paginar(
                    incluirInactivos,
                    "true".equals(peticion.getParameter("mostrar_inactivos")),
                    Integer.parseInt(peticion.getParameter("pagina")),
                    Integer.parseInt(peticion.getParameter("por_pagina") == null
                        ? "10" : peticion.getParameter("por_pagina")),
                    java.util.Objects.toString(peticion.getParameter("q"), ""),
                    java.util.Objects.toString(peticion.getParameter("estado"), ""),
                    java.util.Objects.toString(peticion.getParameter("categoria"), "")
                ));
            } else {
                JsonHttp.responder(respuesta, 200, Consultar.todos(incluirInactivos));
            }
        } catch (NumberFormatException error) {
            JsonHttp.mensaje(respuesta, 400, "Paginación incorrecta");
        } catch (Validaciones.Conflicto error) {
            JsonHttp.mensaje(respuesta, 409, error.getMessage());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }

    @Override
    protected void doPost(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            DatosProducto datos = Validaciones.leerProducto(peticion);
            int id = Registrar.registrar(datos);
            JsonHttp.responder(respuesta, 201,
                Map.of("id", id, "mensaje", "Producto registrado correctamente"));
        } catch (Validaciones.PeticionGrande error) {
            JsonHttp.mensaje(respuesta, 413, error.getMessage());
        } catch (Validaciones.ErrorValidacion error) {
            JsonHttp.mensaje(respuesta, 400, error.getMessage());
        } catch (Validaciones.Conflicto error) {
            JsonHttp.mensaje(respuesta, 409, error.getMessage());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        } catch (IOException error) {
            error.printStackTrace();
            JsonHttp.mensaje(respuesta, 500, "No se pudo guardar la imagen");
        }
    }
}

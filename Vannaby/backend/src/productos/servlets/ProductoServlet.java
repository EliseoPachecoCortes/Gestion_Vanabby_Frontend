package productos.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import productos.Actualizar;
import productos.DatosProducto;
import productos.Eliminar;
import productos.Reactivar;
import empleados.Token;
import usuarios.Autorizacion;
import productos.Validaciones;

public class ProductoServlet extends HttpServlet {
    @Override
    protected void doPut(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            int id = Validaciones.leerId(peticion.getPathInfo());
            DatosProducto datos = Validaciones.leerProducto(peticion);
            Actualizar.actualizar(id, datos);
            JsonHttp.responder(respuesta, 200,
                Map.of("id", id, "mensaje", "Producto actualizado correctamente"));
        } catch (Validaciones.PeticionGrande error) {
            JsonHttp.mensaje(respuesta, 413, error.getMessage());
        } catch (Validaciones.ErrorValidacion error) {
            JsonHttp.mensaje(respuesta, 400, error.getMessage());
        } catch (Validaciones.NoEncontrado error) {
            JsonHttp.mensaje(respuesta, 404, error.getMessage());
        } catch (Validaciones.Conflicto error) {
            JsonHttp.mensaje(respuesta, 409, error.getMessage());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        } catch (IOException error) {
            error.printStackTrace();
            JsonHttp.mensaje(respuesta, 500, "No se pudo guardar la imagen");
        }
    }

    @Override
    protected void doPost(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            int empleado = Token.identificar(peticion.getHeader("Authorization"));

            if (empleado <= 0) {
                JsonHttp.mensaje(respuesta, 401, "Sesion no valida");
                return;
            }

            if (!Autorizacion.puedeGestionarProductos(empleado)) {
                JsonHttp.mensaje(respuesta, 403, "No tiene permiso para reactivar productos");
                return;
            }

            String ruta = peticion.getPathInfo();
            if (ruta == null || !ruta.endsWith("/reactivar")) {
                JsonHttp.mensaje(respuesta, 404, "Ruta inexistente");
                return;
            }

            int id = Validaciones.leerId(
                ruta.substring(0, ruta.length() - "/reactivar".length())
            );

            Reactivar.reactivar(id);
            JsonHttp.mensaje(respuesta, 200, "Producto reactivado correctamente");

        } catch (Validaciones.ErrorValidacion error) {
            JsonHttp.mensaje(respuesta, 400, error.getMessage());
        } catch (Validaciones.NoEncontrado error) {
            JsonHttp.mensaje(respuesta, 404, error.getMessage());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            int id = Validaciones.leerId(peticion.getPathInfo());
            Eliminar.eliminar(id);
            JsonHttp.mensaje(respuesta, 200, "Producto desactivado correctamente");
        } catch (Validaciones.ErrorValidacion error) {
            JsonHttp.mensaje(respuesta, 400, error.getMessage());
        } catch (Validaciones.NoEncontrado error) {
            JsonHttp.mensaje(respuesta, 404, error.getMessage());
        } catch (Validaciones.Conflicto error) {
            JsonHttp.mensaje(respuesta, 409, error.getMessage());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

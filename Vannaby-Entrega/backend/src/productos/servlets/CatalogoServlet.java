package productos.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import productos.Consultar;
import productos.DatosProducto;
import productos.Registrar;
import productos.Validaciones;

public class CatalogoServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            JsonHttp.responder(respuesta, 200, Consultar.todos());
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

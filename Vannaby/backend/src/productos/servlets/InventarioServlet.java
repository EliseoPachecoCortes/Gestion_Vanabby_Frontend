package productos.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import productos.Inventario;
import productos.Validaciones;

public class InventarioServlet extends HttpServlet {
    @Override
    protected void doPut(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            Inventario.guardar(Validaciones.leerStock(peticion));
            JsonHttp.mensaje(respuesta, 200, "Stock actualizado correctamente");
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
        }
    }
}

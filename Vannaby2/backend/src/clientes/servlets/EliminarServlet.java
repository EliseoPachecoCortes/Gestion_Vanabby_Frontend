package clientes.servlets;

import clientes.Eliminar;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class EliminarServlet extends HttpServlet {

    @Override
    protected void doDelete(
        HttpServletRequest peticion,
        HttpServletResponse respuesta
    ) throws IOException {

        try {
            int id = Integer.parseInt(peticion.getParameter("id"));

            if (id <= 0) {
                JsonHttp.mensaje(respuesta, 400, "ID incorrecto");
                return;
            }

            boolean eliminado = Eliminar.eliminar(id);

            JsonHttp.mensaje(
                respuesta,
                eliminado ? 200 : 404,
                eliminado ? "Cliente eliminado" : "Cliente no encontrado"
            );

        } catch (NumberFormatException error) {
            JsonHttp.mensaje(respuesta, 400, "ID incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

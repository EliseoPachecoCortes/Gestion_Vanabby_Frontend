package clientes.servlets;

import clientes.Consultar;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class ConsultarServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest peticion,
        HttpServletResponse respuesta
    ) throws IOException {

        try {
            String parametro = peticion.getParameter("id");

            if (parametro == null) {
                JsonHttp.responder(respuesta, 200, Consultar.listar());
                return;
            }

            int id = Integer.parseInt(parametro);

            if (id <= 0) {
                JsonHttp.mensaje(respuesta, 400, "ID incorrecto");
                return;
            }

            var cliente = Consultar.buscarPorId(id);

            if (cliente.isPresent()) {
                JsonHttp.responder(respuesta, 200, cliente.get());
            } else {
                JsonHttp.mensaje(respuesta, 404, "Cliente no encontrado");
            }

        } catch (NumberFormatException error) {
            JsonHttp.mensaje(respuesta, 400, "ID incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

package clientes.direcciones.servlets;

import clientes.direcciones.Consultar;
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
            int clienteId = Integer.parseInt(
                peticion.getParameter("clienteId")
            );

            if (clienteId <= 0) {
                JsonHttp.mensaje(respuesta, 400, "ID de cliente incorrecto");
                return;
            }

            JsonHttp.responder(
                respuesta, 200, Consultar.listarPorCliente(clienteId)
            );

        } catch (NumberFormatException error) {
            JsonHttp.mensaje(respuesta, 400, "ID de cliente incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

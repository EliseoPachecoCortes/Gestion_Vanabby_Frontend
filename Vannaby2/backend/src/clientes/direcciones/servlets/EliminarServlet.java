package clientes.direcciones.servlets;

import clientes.direcciones.Eliminar;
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
            int direccionId = Integer.parseInt(
                peticion.getParameter("direccionId")
            );

            int clienteId = Integer.parseInt(
                peticion.getParameter("clienteId")
            );

            if (direccionId <= 0) {
                JsonHttp.mensaje(respuesta, 400, "ID de direccion incorrecto");
                return;
            }

            if (clienteId <= 0) {
                JsonHttp.mensaje(respuesta, 400, "ID de cliente incorrecto");
                return;
            }

            boolean eliminada = Eliminar.eliminar(direccionId, clienteId);

            JsonHttp.mensaje(
                respuesta,
                eliminada ? 200 : 404,
                eliminada ? "Direccion eliminada" : "Direccion no encontrada"
            );

        } catch (NumberFormatException error) {
            JsonHttp.mensaje(respuesta, 400, "Identificador incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

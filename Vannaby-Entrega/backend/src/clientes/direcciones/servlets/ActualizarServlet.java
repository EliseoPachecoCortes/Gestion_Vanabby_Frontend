package clientes.direcciones.servlets;

import clientes.direcciones.DireccionCliente;
import clientes.direcciones.Validaciones;
import clientes.direcciones.Validaciones;
import clientes.direcciones.Actualizar;
import http.JsonHttp;
import com.google.gson.JsonParseException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class ActualizarServlet extends HttpServlet {

    @Override
    protected void doPut(
        HttpServletRequest peticion,
        HttpServletResponse respuesta
    ) throws IOException {

        try {
            DireccionCliente direccion =
                JsonHttp.leer(peticion, DireccionCliente.class);

            String errorValidacion = Validaciones.validar(direccion);

            if (errorValidacion != null) {
                JsonHttp.mensaje(respuesta, 400, errorValidacion);
                return;
            }

            boolean actualizada = Actualizar.actualizar(direccion);

            JsonHttp.mensaje(
                respuesta,
                actualizada ? 200 : 404,
                actualizada ? "Direccion actualizada" : "Direccion no encontrada"
            );

        } catch (JsonParseException error) {
            JsonHttp.mensaje(respuesta, 400, "JSON incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

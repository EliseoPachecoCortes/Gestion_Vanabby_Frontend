package clientes.servlets;

import clientes.Cliente;
import clientes.Validaciones;
import clientes.Actualizar;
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
            Cliente cliente = JsonHttp.leer(peticion, Cliente.class);

            String errorValidacion = Validaciones.validar(cliente);

            if (errorValidacion != null) {
                JsonHttp.mensaje(respuesta, 400, errorValidacion);
                return;
            }

            boolean actualizado = Actualizar.actualizar(
                cliente.clienteId(),
                cliente.nombre(),
                cliente.apPaterno(),
                cliente.apMaterno(),
                cliente.telefono(),
                cliente.correo()
            );

            JsonHttp.mensaje(
                respuesta,
                actualizado ? 200 : 404,
                actualizado ? "Cliente actualizado" : "Cliente no encontrado"
            );

        } catch (JsonParseException error) {
            JsonHttp.mensaje(respuesta, 400, "JSON incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

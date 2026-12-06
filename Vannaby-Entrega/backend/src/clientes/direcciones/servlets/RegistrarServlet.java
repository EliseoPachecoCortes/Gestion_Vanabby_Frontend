package clientes.direcciones.servlets;

import clientes.direcciones.DireccionCliente;
import clientes.direcciones.Validaciones;
import clientes.direcciones.Validaciones;
import clientes.direcciones.Registrar;
import http.JsonHttp;
import com.google.gson.JsonParseException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class RegistrarServlet extends HttpServlet {

    @Override
    protected void doPost(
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

            boolean registrada = Registrar.registrar(direccion);

            JsonHttp.mensaje(
                respuesta,
                registrada ? 201 : 500,
                registrada ? "Direccion registrada" : "No se pudo registrar"
            );

        } catch (JsonParseException error) {
            JsonHttp.mensaje(respuesta, 400, "JSON incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

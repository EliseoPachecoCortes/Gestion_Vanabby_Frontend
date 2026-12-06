package clientes.servlets;

import clientes.Cliente;
import clientes.Validaciones;
import clientes.Registrar;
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
            Cliente cliente = JsonHttp.leer(peticion, Cliente.class);

            String errorValidacion = Validaciones.validar(cliente);

            if (errorValidacion != null) {
                JsonHttp.mensaje(respuesta, 400, errorValidacion);
                return;
            }

            boolean registrado = Registrar.registrar(
                cliente.clienteId(),
                cliente.nombre(),
                cliente.apPaterno(),
                cliente.apMaterno(),
                cliente.telefono(),
                cliente.correo()
            );

            JsonHttp.mensaje(
                respuesta,
                registrado ? 201 : 500,
                registrado ? "Cliente registrado" : "No se pudo registrar"
            );

        } catch (JsonParseException error) {
            JsonHttp.mensaje(respuesta, 400, "JSON incorrecto");
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

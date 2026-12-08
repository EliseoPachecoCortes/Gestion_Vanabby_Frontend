package empleados.servlets;

import empleados.Autenticar;
import empleados.Token;
import http.JsonHttp;
import jakarta.servlet.http.*;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.sql.SQLException;
import java.security.GeneralSecurityException;
import java.util.Map;

public class LoginServlet extends HttpServlet {

    private record Credenciales(
        String nombreUsuario,
        String claveHash
    ) {}

    @Override
    protected void doPost(
        HttpServletRequest peticion,
        HttpServletResponse respuesta
    ) throws IOException {

        try {
            Credenciales datos = JsonHttp.leer(
                peticion, Credenciales.class
            );

            if (datos == null) {
                JsonHttp.mensaje(respuesta, 400, "Datos obligatorios");
                return;
            }

            var usuario = Autenticar.autenticar(
                datos.nombreUsuario(),
                datos.claveHash()
            );

            if (usuario == null) {
                JsonHttp.mensaje(
                    respuesta, 401, "Credenciales incorrectas"
                );
                return;
            }

            JsonHttp.responder(respuesta, 200, Map.of(
                "token", Token.generar(usuario),
                "usuario", usuario
            ));

        } catch (JsonParseException error) {
            JsonHttp.mensaje(respuesta, 400, "JSON incorrecto");

        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);

        } catch (GeneralSecurityException error) {
            JsonHttp.mensaje(respuesta, 500, "Error de autenticacion");
        }
    }
}

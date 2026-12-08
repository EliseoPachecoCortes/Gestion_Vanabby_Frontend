package usuarios.servlets;

import usuarios.*;
import empleados.Token;
import http.JsonHttp;
import jakarta.servlet.http.*;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.sql.SQLException;
import java.security.GeneralSecurityException;
import java.util.Map;
import java.util.NoSuchElementException;

public class UsuarioServlet extends HttpServlet {

    private record Estado(Boolean activo) {}

    @Override
    protected void service(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            int admin = Token.identificar(
                req.getHeader("Authorization")
            );

            if (admin <= 0) {
                JsonHttp.mensaje(res, 401, "Sesion no valida");
                return;
            }

            if (!Autorizacion.esAdministrador(admin)) {
                JsonHttp.mensaje(res, 403, "Acceso exclusivo del administrador");
                return;
            }

            String ruta = req.getPathInfo();
            if (ruta == null) ruta = "/";

            String metodo = req.getMethod();

            if (metodo.equals("GET") && ruta.equals("/")) {

                JsonHttp.responder(res, 200, Consultar.listar());

            } else if (metodo.equals("GET") && ruta.equals("/roles")) {

                JsonHttp.responder(res, 200, Roles.listar());

            } else if (metodo.equals("POST") && ruta.equals("/")) {

                DatosUsuario datos = JsonHttp.leer(req, DatosUsuario.class);

                if (datos == null)
                    throw new IllegalArgumentException("Datos obligatorios");

                int id = Registrar.registrar(datos);

                JsonHttp.responder(res, 201, Map.of(
                    "id", id, "mensaje", "Usuario registrado"
                ));

            } else if (metodo.equals("PUT") && ruta.matches("/[0-9]+")) {

                int id = Integer.parseInt(ruta.substring(1));

                DatosUsuario datos = JsonHttp.leer(req, DatosUsuario.class);

                if (datos == null)
                    throw new IllegalArgumentException("Datos obligatorios");

                Actualizar.actualizar(id, admin, datos);
                JsonHttp.mensaje(res, 200, "Usuario actualizado");

            } else if (metodo.equals("PATCH") &&
                       ruta.matches("/[0-9]+/estado")) {

                int id = Integer.parseInt(ruta.split("/")[1]);
                Estado estado = JsonHttp.leer(req, Estado.class);

                if (estado == null || estado.activo() == null)
                    throw new IllegalArgumentException("Estado obligatorio");

                CambiarEstado.cambiar(id, admin, estado.activo());
                JsonHttp.mensaje(res, 200, "Estado actualizado");

            } else if (metodo.equals("POST") &&
                       ruta.matches("/[0-9]+/desbloquear")) {

                int id = Integer.parseInt(ruta.split("/")[1]);
                Desbloquear.desbloquear(id, admin);
                JsonHttp.mensaje(res, 200, "Usuario desbloqueado");

            } else {
                JsonHttp.mensaje(res, 404, "Ruta inexistente");
            }

        } catch (IllegalArgumentException | JsonParseException e) {
            JsonHttp.mensaje(res, 400, e.getMessage());

        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);

        } catch (GeneralSecurityException e) {
            JsonHttp.mensaje(res, 500, "Error al generar la contraseña");
        }
    }
}

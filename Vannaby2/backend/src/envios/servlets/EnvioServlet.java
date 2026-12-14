package envios.servlets;

import envios.*;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.time.DateTimeException;
import java.util.Map;
import java.util.NoSuchElementException;

public class EnvioServlet extends HttpServlet {

    public record Estado(String estado, String notas) {}

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse res)
        throws ServletException, IOException {

        String ruta = req.getPathInfo();
        if (ruta == null) ruta = "";

        try {
            switch (req.getMethod()) {

                case "GET" -> {
                    if (ruta.isEmpty() || ruta.equals("/"))
                        JsonHttp.responder(res, 200, Consultar.listar());
                    else
                        JsonHttp.mensaje(res, 404, "Ruta no encontrada");
                }

                case "POST" -> {
                    if (!ruta.isEmpty() && !ruta.equals("/"))
                        throw new IllegalArgumentException();

                    int id = Registrar.registrar(datos(req));

                    JsonHttp.responder(res, 201, Map.of(
                        "id", id,
                        "mensaje", "Envio registrado correctamente"
                    ));
                }

                case "PUT" -> {
                    if (!ruta.matches("/[1-9][0-9]*"))
                        throw new IllegalArgumentException();

                    Actualizar.actualizar(id(ruta), datos(req));

                    JsonHttp.mensaje(res, 200,
                        "Envio actualizado correctamente");
                }

                case "PATCH" -> {
                    if (!ruta.matches("/[1-9][0-9]*/estado"))
                        throw new IllegalArgumentException();

                    Estado d = JsonHttp.leer(req, Estado.class);

                    if (d == null)
                        throw new IllegalArgumentException();

                    CambiarEstado.cambiar(
                        id(ruta), d.estado(), d.notas()
                    );

                    JsonHttp.mensaje(res, 200,
                        "Estado actualizado correctamente");
                }

                default -> super.service(req, res);
            }

        } catch (IllegalArgumentException | JsonSyntaxException
                 | DateTimeException e) {

            JsonHttp.mensaje(res, 400,
                e.getMessage() == null
                    ? "Datos incorrectos" : e.getMessage());

        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());

        } catch (IllegalStateException e) {
            JsonHttp.mensaje(res, 409, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    private DatosEnvio datos(HttpServletRequest req) throws IOException {
        DatosEnvio d = JsonHttp.leer(req, DatosEnvio.class);

        if (d == null)
            throw new IllegalArgumentException();

        return d;
    }

    private int id(String ruta) {
        return Integer.parseInt(ruta.split("/")[1]);
    }
}

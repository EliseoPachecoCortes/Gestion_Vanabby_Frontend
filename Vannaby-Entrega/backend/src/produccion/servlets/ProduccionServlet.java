package produccion.servlets;

import produccion.*;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import java.util.NoSuchElementException;

public class ProduccionServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            if (req.getServletPath().endsWith("/historial")) {
                JsonHttp.responder(res, 200, Historial.listar());
            } else {
                JsonHttp.responder(res, 200, Consultar.listar());
            }
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPost(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        if (!req.getServletPath().equals("/api/produccion")) {
            JsonHttp.mensaje(res, 405, "Operacion no permitida");
            return;
        }

        try {
            DatosProduccion datos = JsonHttp.leer(
                req, DatosProduccion.class
            );

            int id = Registrar.registrar(datos);

            JsonHttp.responder(res, 201, Map.of(
                "produccionId", id,
                "mensaje", "Produccion registrada correctamente"
            ));

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");

        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());

        } catch (IllegalStateException e) {
            JsonHttp.mensaje(res, 409, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

package recetas.servlets;

import recetas.*;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class RecetaServlet extends HttpServlet {

    @Override
    protected void doPost(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            DatosReceta datos = JsonHttp.leer(req, DatosReceta.class);

            if (datos == null ||
                datos.productoId() <= 0 ||
                datos.rendimiento() <= 0 ||
                datos.tiempoMin() <= 0 ||
                datos.ingredientes() == null ||
                datos.ingredientes().isEmpty() ||
                datos.pasos() == null ||
                datos.pasos().isEmpty()) {

                JsonHttp.mensaje(res, 400, "Datos de receta incorrectos");
                return;
            }

            int id = Registrar.guardar(datos);

            JsonHttp.responder(res, 201, Map.of(
                "recetaId", id,
                "mensaje", "Receta guardada correctamente"
            ));

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

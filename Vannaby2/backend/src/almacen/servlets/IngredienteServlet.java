package almacen.servlets;

import almacen.*;
import almacen.Ingrediente;
import com.google.gson.JsonSyntaxException;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class IngredienteServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {
        try {
            JsonHttp.responder(res, 200, Consultar.consultar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res)
        throws IOException {
        guardar(req, res, true);
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res)
        throws IOException {
        guardar(req, res, false);
    }

    private void guardar(
        HttpServletRequest req, HttpServletResponse res, boolean nuevo
    ) throws IOException {
        try {
            Ingrediente datos = JsonHttp.leer(req, Ingrediente.class);

            if (datos == null || datos.nombre() == null
                || datos.nombre().isBlank() || datos.unidadMedidaId() <= 0) {
                JsonHttp.mensaje(res, 400, "Datos incompletos");
                return;
            }

            Ingrediente resultado = nuevo
                ? Registrar.registrar(datos)
                : Actualizar.actualizar(id(req), datos);

            if (resultado == null) {
                JsonHttp.mensaje(res, 404, "Ingrediente no encontrado");
                return;
            }

            JsonHttp.responder(res, nuevo ? 201 : 200, resultado);

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
        } catch (IllegalStateException e) {
            JsonHttp.mensaje(res, 409, e.getMessage());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse res)
        throws IOException {
        try {
            boolean eliminado = Eliminar.eliminar(id(req));

            JsonHttp.mensaje(
                res,
                eliminado ? 200 : 404,
                eliminado ? "Ingrediente eliminado"
                          : "Ingrediente no encontrado"
            );

        } catch (IllegalArgumentException e) {
            JsonHttp.mensaje(res, 400, "Identificador incorrecto");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    private int id(HttpServletRequest req) {
        String ruta = req.getPathInfo();

        if (ruta == null || ruta.length() < 2)
            throw new IllegalArgumentException();

        return Integer.parseInt(ruta.substring(1));
    }
}

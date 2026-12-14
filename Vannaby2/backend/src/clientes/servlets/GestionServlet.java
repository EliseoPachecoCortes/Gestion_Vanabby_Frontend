package clientes.servlets;

import clientes.gestion.*;
import http.JsonHttp;
import com.google.gson.JsonParseException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import java.util.NoSuchElementException;

public class GestionServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        try {
            JsonHttp.responder(res, 200, Consultar.listar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        try {
            int id = Registrar.registrar(datos(req));

            JsonHttp.responder(res, 201, Map.of(
                "id", id,
                "mensaje", "Cliente registrado correctamente"
            ));

        } catch (IllegalArgumentException | JsonParseException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        try {
            Actualizar.actualizar(id(req), datos(req));

            JsonHttp.mensaje(res, 200,
                "Cliente actualizado correctamente");

        } catch (IllegalArgumentException | JsonParseException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        try {
            boolean eliminado = Eliminar.eliminar(id(req));

            JsonHttp.mensaje(res, eliminado ? 200 : 404,
                eliminado ? "Cliente eliminado correctamente"
                          : "Cliente no encontrado");

        } catch (IllegalArgumentException e) {
            JsonHttp.mensaje(res, 400, "Identificador incorrecto");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    private Datos datos(HttpServletRequest req) throws IOException {
        Datos d = JsonHttp.leer(req, Datos.class);

        if (d == null)
            throw new IllegalArgumentException();

        return d;
    }

    private int id(HttpServletRequest req) {
        String ruta = req.getPathInfo();

        if (ruta == null || !ruta.matches("/[1-9][0-9]*"))
            throw new IllegalArgumentException();

        return Integer.parseInt(ruta.substring(1));
    }
}

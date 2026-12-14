package compras.proveedores.servlets;

import compras.proveedores.*;

import com.google.gson.JsonSyntaxException;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class ProveedorServlet extends HttpServlet {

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
            Proveedor datos = JsonHttp.leer(req, Proveedor.class);

            if (datos == null || datos.nombre() == null
                || datos.nombre().isBlank()) {
                JsonHttp.mensaje(res, 400, "Nombre requerido");
                return;
            }

            Proveedor resultado = nuevo ? Registrar.registrar(datos)
                : Actualizar.actualizar(id(req), datos);

            if (resultado == null) {
                JsonHttp.mensaje(res, 404, "Proveedor no encontrado");
                return;
            }

            JsonHttp.responder(res, nuevo ? 201 : 200, resultado);

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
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
                eliminado ? "Proveedor eliminado"
                          : "Proveedor no encontrado");

        } catch (IllegalArgumentException e) {
            JsonHttp.mensaje(res, 400, "Identificador incorrecto");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    private int id(HttpServletRequest req) {
        String ruta = req.getPathInfo();

        if (ruta == null || !ruta.matches("/[0-9]+"))
            throw new IllegalArgumentException();

        int id = Integer.parseInt(ruta.substring(1));

        if (id <= 0) throw new IllegalArgumentException();

        return id;
    }
}

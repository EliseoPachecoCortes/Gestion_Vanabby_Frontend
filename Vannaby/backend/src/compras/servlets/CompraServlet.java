package compras.servlets;

import compras.*;

import com.google.gson.JsonSyntaxException;
import http.JsonHttp;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class CompraServlet extends HttpServlet {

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

        try {
            String ruta = req.getPathInfo();

            if (ruta == null || ruta.equals("/")) {

                Orden orden = JsonHttp.leer(req, Orden.class);

                JsonHttp.responder(res, 201,
                    Registrar.registrar(orden));

            } else if (ruta.matches("/[0-9]+/recibir")) {

                int id = Integer.parseInt(ruta.split("/")[1]);

                Recepcion datos = JsonHttp.leer(req, Recepcion.class);
                Compra compra = Recibir.recibir(id, datos);

                if (compra == null) {
                    JsonHttp.mensaje(res, 409,
                        "La compra no existe o no esta pendiente");
                    return;
                }

                JsonHttp.responder(res, 200, compra);

            } else {
                JsonHttp.mensaje(res, 404, "Ruta no encontrada");
            }

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse res)
        throws ServletException, IOException {

        if ("PATCH".equals(req.getMethod())) {
            cancelar(req, res);
        } else {
            super.service(req, res);
        }
    }

    private void cancelar(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            String ruta = req.getPathInfo();

            if (ruta == null || !ruta.matches("/[0-9]+")) {
                JsonHttp.mensaje(res, 400, "Identificador incorrecto");
                return;
            }

            int id = Integer.parseInt(ruta.substring(1));
            Cambio datos = JsonHttp.leer(req, Cambio.class);

            if (datos == null || !"Cancelada".equals(datos.estado())) {
                JsonHttp.mensaje(res, 400, "Estado incorrecto");
                return;
            }

            boolean cancelada = Cancelar.cancelar(id);

            JsonHttp.mensaje(res, cancelada ? 200 : 409,
                cancelada ? "Compra cancelada"
                          : "La compra no existe o no esta pendiente");

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

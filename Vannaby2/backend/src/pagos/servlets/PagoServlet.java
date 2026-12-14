package pagos.servlets;

import pagos.*;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.NoSuchElementException;

public class PagoServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            JsonHttp.responder(res, 200, Consultar.listar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPost(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            DatosPago datos = JsonHttp.leer(req, DatosPago.class);

            JsonHttp.responder(res, 200, Registrar.registrar(datos));

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, e.getMessage());

        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());

        } catch (IllegalStateException e) {
            JsonHttp.mensaje(res, 409, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

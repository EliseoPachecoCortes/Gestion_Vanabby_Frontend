package catalogos.codigospostales.servlets;

import catalogos.codigospostales.Consultar;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class ConsultarServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        String cp = req.getParameter("cp");

        if (cp == null || !cp.matches("[0-9]{5}")) {
            JsonHttp.mensaje(res, 400,
                "El código postal debe tener 5 dígitos.");
            return;
        }

        try {
            JsonHttp.responder(res, 200, Consultar.buscar(cp));
        } catch (SQLException error) {
            JsonHttp.errorSQL(res, error);
        }
    }
}

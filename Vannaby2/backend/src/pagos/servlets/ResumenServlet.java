package pagos.servlets;

import pagos.Resumen;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class ResumenServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            JsonHttp.responder(res, 200, Resumen.consultar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

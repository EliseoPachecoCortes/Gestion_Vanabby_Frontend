package clientes.servlets;

import clientes.Directorio;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class DirectorioServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        try {
            JsonHttp.responder(res, 200, Directorio.consultar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

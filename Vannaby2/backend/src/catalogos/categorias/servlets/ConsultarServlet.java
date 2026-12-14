package catalogos.categorias.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;

public class ConsultarServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            JsonHttp.responder(respuesta, 200, catalogos.categorias.Consultar.todas());
        } catch (SQLException error) {
            JsonHttp.errorSQL(respuesta, error);
        }
    }
}

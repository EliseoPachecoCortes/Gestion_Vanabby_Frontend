package envios.servlets;

import envios.catalogos.Consultar;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class CatalogosServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        String tipo = switch (req.getServletPath()) {
            case "/api/envios/pedidos" -> "pedidos";
            case "/api/direcciones" -> "direcciones";
            case "/api/empleados" -> "empleados";
            default -> "";
        };

        try {
            JsonHttp.responder(res, 200, Consultar.listar(tipo));
        } catch (IllegalArgumentException e) {
            JsonHttp.mensaje(res, 404, "Catalogo no encontrado");
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

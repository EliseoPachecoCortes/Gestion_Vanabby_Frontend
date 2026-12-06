package catalogos.pedidos;

import database.Conexion;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class PrioridadesServlet extends HttpServlet {

    public record Prioridad(int prioridadId, String nombrePrioridad) {}

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        List<Prioridad> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT prioridad_id, nombre_prioridad
                 FROM vanabby.prioridad
                 ORDER BY prioridad_id
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Prioridad(r.getInt(1), r.getString(2)));
            }

            JsonHttp.responder(res, 200, lista);

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

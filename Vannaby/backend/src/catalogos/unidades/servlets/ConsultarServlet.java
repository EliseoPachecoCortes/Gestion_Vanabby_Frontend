package catalogos.unidades.servlets;

import database.Conexion;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ConsultarServlet extends HttpServlet {

    public record UnidadMedida(
        int unidadMedidaId,
        String simbolo,
        String descripcion
    ) {}

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        List<UnidadMedida> unidades = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT unidad_medida_id, simbolo, descripcion
                 FROM vanabby.unidad_medida
                 ORDER BY unidad_medida_id
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                unidades.add(new UnidadMedida(
                    r.getInt("unidad_medida_id"),
                    r.getString("simbolo"),
                    r.getString("descripcion")
                ));
            }

            JsonHttp.responder(res, 200, unidades);

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

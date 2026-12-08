package catalogos.pedidos;

import database.Conexion;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class EstadosServlet extends HttpServlet {

    public record Estado(int estadoPedidoId, String nombreEstado) {}

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res)
        throws IOException {

        List<Estado> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT estado_pedido_id, nombre_estado
                 FROM vanabby.estado_pedido
                 ORDER BY estado_pedido_id
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Estado(r.getInt(1), r.getString(2)));
            }

            JsonHttp.responder(res, 200, lista);

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

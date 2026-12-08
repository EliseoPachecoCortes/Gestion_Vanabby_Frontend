package pagos.servlets;

import pagos.ConsultarCorte;
import pagos.CerrarCaja;
import empleados.Token;
import database.Conexion;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.*;

public class CorteServlet extends HttpServlet {

    private int autorizar(
        HttpServletRequest req, HttpServletResponse res
    ) throws SQLException, IOException {

        int id = Token.identificar(req.getHeader("Authorization"));

        if (id <= 0) {
            JsonHttp.mensaje(res, 401, "Sesion no valida");
            return 0;
        }

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT 1
                 FROM vanabby.empleado e
                 JOIN vanabby.rol r ON r.rol_id = e.rol_id
                 WHERE e.empleado_id = ?
                   AND e.activo = TRUE
                   AND e.bloqueado = 0
                   AND r.nombre_rol IN ('ADMIN', 'CAJERO')
                 """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                if (r.next()) return id;
            }
        }

        JsonHttp.mensaje(res, 403, "Acceso no autorizado");
        return 0;
    }

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            if (autorizar(req, res) == 0) return;
            JsonHttp.responder(res, 200, ConsultarCorte.consultar());
        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    @Override
    protected void doPost(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {
            int id = autorizar(req, res);

            if (id == 0) return;

            var datos = JsonHttp.leer(req, CerrarCaja.Datos.class);

            JsonHttp.responder(res, 201,
                CerrarCaja.registrar(id, datos));

        } catch (IllegalArgumentException | JsonSyntaxException e) {
            JsonHttp.mensaje(res, 400, e.getMessage());

        } catch (SQLException e) {
            if ("23505".equals(e.getSQLState())) {
                JsonHttp.mensaje(res, 409,
                    "Ya existe un corte de caja para el dia de hoy");
            } else {
                JsonHttp.errorSQL(res, e);
            }
        }
    }
}

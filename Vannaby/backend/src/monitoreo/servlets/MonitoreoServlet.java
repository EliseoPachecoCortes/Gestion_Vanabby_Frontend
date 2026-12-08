package monitoreo.servlets;

import monitoreo.*;
import empleados.Token;
import usuarios.Autorizacion;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

public class MonitoreoServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        try {

            int empleadoId = Token.identificar(
                req.getHeader("Authorization")
            );

            if (empleadoId <= 0) {
                JsonHttp.mensaje(res, 401, "Sesion no valida");
                return;
            }

            if (!Autorizacion.esAdministrador(empleadoId)) {
                JsonHttp.mensaje(res, 403, "Acceso no autorizado");
                return;
            }

            String periodo = req.getParameter("periodo");

            int dias = switch (periodo == null ? "hoy" : periodo) {
                case "hoy" -> 1;
                case "semana" -> 7;
                case "mes" -> 30;
                default -> throw new IllegalArgumentException(
                    "Periodo incorrecto"
                );
            };

            String ruta = req.getPathInfo();

            if (ruta == null) ruta = "/";

            Object resultado = switch (ruta) {
                case "/pedidos" -> Pedidos.consultar(dias);
                case "/almacen" -> Almacen.consultar(dias);
                case "/clientes" -> Clientes.consultar(dias);
                case "/consumo" -> Consumo.consultar(dias);
                case "/auditoria" -> Auditoria.consultar();
                default -> null;
            };

            if (resultado == null) {
                JsonHttp.mensaje(res, 404, "Ruta inexistente");
                return;
            }

            JsonHttp.responder(res, 200, resultado);

        } catch (IllegalArgumentException e) {
            JsonHttp.mensaje(res, 400, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

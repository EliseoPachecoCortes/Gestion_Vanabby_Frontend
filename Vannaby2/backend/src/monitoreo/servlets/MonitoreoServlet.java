package monitoreo.servlets;

import monitoreo.*;
import empleados.Token;
import usuarios.Autorizacion;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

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
                case "custom" -> 1;
                default -> throw new IllegalArgumentException(
                    "Periodo incorrecto"
                );
            };

            String ruta = req.getPathInfo();

            if (ruta == null) ruta = "/";

            LocalDate hoy = LocalDate.now();
            LocalDate desde = hoy.minusDays(dias - 1);
            LocalDate hasta = hoy;

            if ("custom".equals(periodo)) {
                if (!ruta.equals("/pedidos") &&
                    !ruta.equals("/almacen") &&
                    !ruta.equals("/clientes"))
                    throw new IllegalArgumentException("Periodo no disponible");

                String inicio = req.getParameter("desde");
                String fin = req.getParameter("hasta");

                if (inicio == null || fin == null)
                    throw new IllegalArgumentException("Indica ambas fechas");

                try {
                    desde = LocalDate.parse(inicio);
                    hasta = LocalDate.parse(fin);
                } catch (DateTimeParseException e) {
                    throw new IllegalArgumentException("Fechas incorrectas");
                }

                if (desde.isAfter(hasta) || hasta.isAfter(hoy))
                    throw new IllegalArgumentException("Intervalo de fechas incorrecto");
            }

            LocalDate hastaExclusiva = hasta.plusDays(1);

            Object resultado = switch (ruta) {
                case "/pedidos" -> Pedidos.consultar(desde, hastaExclusiva);
                case "/almacen" -> Almacen.consultar(desde, hastaExclusiva);
                case "/clientes" -> Clientes.consultar(desde, hastaExclusiva);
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

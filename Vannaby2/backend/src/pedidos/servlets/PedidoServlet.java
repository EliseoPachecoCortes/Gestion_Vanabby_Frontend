package pedidos.servlets;

import pedidos.*;
import http.JsonHttp;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.time.DateTimeException;
import java.util.NoSuchElementException;

public class PedidoServlet extends HttpServlet {

    public record Cambio(int estadoPedidoId, int prioridadId) {}
    public record Cancelacion(String motivo, String comentario) {}

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse res)
        throws ServletException, IOException {

        String ruta = req.getPathInfo();
        if (ruta == null) ruta = "";

        try {
            switch (req.getMethod()) {

                case "GET" -> {
                    if (ruta.isEmpty() || ruta.equals("/"))
                        JsonHttp.responder(res, 200, Consultar.listar());
                    else
                        JsonHttp.mensaje(res, 404, "Ruta no encontrada");
                }

                case "POST" -> {
                    if (ruta.equals("/disponibilidad")) {
                        JsonHttp.responder(res, 200,
                            Disponibilidad.consultar(
                                JsonHttp.leer(req, Disponibilidad.Solicitud.class)
                            ));
                    } else if (ruta.isEmpty() || ruta.equals("/")) {

                        JsonHttp.responder(res, 201,
                            Registrar.registrar(datos(req)));

                    } else if (ruta.matches("/[1-9][0-9]*/cancelar")) {

                        Cancelacion d = JsonHttp.leer(req, Cancelacion.class);

                        if (d == null)
                            throw new IllegalArgumentException();

                        JsonHttp.responder(res, 200,
                            Cancelar.cancelar(
                                id(ruta), d.motivo(), d.comentario()
                            ));

                    } else {
                        JsonHttp.mensaje(res, 404, "Ruta no encontrada");
                    }
                }

                case "PUT" -> {
                    if (!ruta.matches("/[1-9][0-9]*"))
                        throw new IllegalArgumentException();

                    JsonHttp.responder(res, 200,
                        Actualizar.actualizar(id(ruta), datos(req)));
                }

                case "PATCH" -> {
                    Cambio d = JsonHttp.leer(req, Cambio.class);

                    if (d == null)
                        throw new IllegalArgumentException();

                    if (ruta.matches("/[1-9][0-9]*/estado")) {

                        JsonHttp.responder(res, 200,
                            CambiarEstado.cambiar(
                                id(ruta), d.estadoPedidoId()
                            ));

                    } else if (ruta.matches("/[1-9][0-9]*/prioridad")) {

                        JsonHttp.responder(res, 200,
                            d.prioridadId() == 4
                                ? PagoUrgente.cambiarPrioridad(id(ruta))
                                : CambiarPrioridad.cambiar(
                                    id(ruta), d.prioridadId()
                                ));

                    } else {
                        JsonHttp.mensaje(res, 404, "Ruta no encontrada");
                    }
                }

                default -> super.service(req, res);
            }

        } catch (IllegalArgumentException | JsonSyntaxException
                 | DateTimeException e) {
            JsonHttp.mensaje(res, 400, "Datos incorrectos");

        } catch (NoSuchElementException e) {
            JsonHttp.mensaje(res, 404, e.getMessage());

        } catch (IllegalStateException e) {
            JsonHttp.mensaje(res, 409, e.getMessage());

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }

    private DatosPedido datos(HttpServletRequest req) throws IOException {
        DatosPedido d = JsonHttp.leer(req, DatosPedido.class);

        if (d == null)
            throw new IllegalArgumentException();

        return d;
    }

    private int id(String ruta) {
        return Integer.parseInt(ruta.split("/")[1]);
    }
}

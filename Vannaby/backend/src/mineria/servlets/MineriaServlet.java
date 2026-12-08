package mineria.servlets;

import mineria.*;
import http.JsonHttp;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.*;

public class MineriaServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req, HttpServletResponse res
    ) throws IOException {

        String ruta = req.getPathInfo();

        try {
            switch (ruta == null ? "" : ruta) {

                case "/asociacion" ->
                    JsonHttp.responder(res, 200, Asociacion.listar());

                case "/rfm" -> {
                    var clientes = Rfm.listar();
                    var resumen = new ArrayList<Map<String, Object>>();

                    for (String segmento : List.of(
                        "VIP", "Frecuentes", "En riesgo", "Nuevos"
                    )) {
                        long cantidad = clientes.stream()
                            .filter(c -> segmento.equals(c.get("segmento")))
                            .count();

                        resumen.add(Map.of(
                            "segmento", segmento,
                            "clientes", cantidad
                        ));
                    }

                    JsonHttp.responder(res, 200, Map.of(
                        "resumen", resumen,
                        "clientes", clientes
                    ));
                }

                case "/pronostico-insumos" ->
                    JsonHttp.responder(res, 200,
                        PronosticoInsumos.listar());

                case "/anomalias" ->
                    JsonHttp.responder(res, 200, Map.of(
                        "inventario", AnomaliasInventario.listar(),
                        "ventas", AnomaliasVentas.listar()
                    ));

                case "/proyeccion-ventas" ->
                    JsonHttp.responder(res, 200, Map.of(
                        "proyeccion", ProyeccionVentas.listar(),
                        "temporalidad", ProyeccionVentas.temporalidad()
                    ));

                default ->
                    JsonHttp.mensaje(res, 404, "Consulta no encontrada");
            }

        } catch (SQLException e) {
            JsonHttp.errorSQL(res, e);
        }
    }
}

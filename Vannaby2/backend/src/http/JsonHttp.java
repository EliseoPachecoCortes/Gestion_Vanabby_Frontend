package http;

import com.google.gson.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.Map;

public class JsonHttp {

    private static final Gson gson = new GsonBuilder()
        .serializeNulls()
        .registerTypeAdapter(
            LocalDateTime.class,
            (JsonSerializer<LocalDateTime>) (fecha, tipo, contexto) ->
                new JsonPrimitive(fecha.toString())
        )
        .create();

    public static <T> T leer(
        HttpServletRequest peticion, Class<T> tipo
    ) throws IOException {
        peticion.setCharacterEncoding("UTF-8");
        return gson.fromJson(peticion.getReader(), tipo);
    }

    public static void responder(
        HttpServletResponse respuesta, int estado, Object datos
    ) throws IOException {
        respuesta.setStatus(estado);
        respuesta.setContentType("application/json");
        respuesta.setCharacterEncoding("UTF-8");
        gson.toJson(datos, respuesta.getWriter());
    }

    public static void mensaje(
        HttpServletResponse respuesta, int estado, String mensaje
    ) throws IOException {
        responder(respuesta, estado, Map.of("mensaje", mensaje));
    }

    public static void errorSQL(
        HttpServletResponse respuesta, SQLException error
    ) throws IOException {

        String estado = error.getSQLState();

        if ("23505".equals(estado)) {
            mensaje(respuesta, 409, "El registro ya existe");
        } else if ("23503".equals(estado)) {
            mensaje(respuesta, 409, "Conflicto con registros relacionados");
        } else if ("23502".equals(estado) ||
                   (estado != null && estado.startsWith("22"))) {
            mensaje(respuesta, 400, "Datos incorrectos");
        } else {
            error.printStackTrace();
            mensaje(respuesta, 500, "Error en la base de datos");
        }
    }
}

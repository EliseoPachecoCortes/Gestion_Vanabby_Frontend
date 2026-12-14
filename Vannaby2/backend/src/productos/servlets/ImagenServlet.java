package productos.servlets;

import http.JsonHttp;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import productos.Imagen;
import productos.Validaciones;

public class ImagenServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest peticion, HttpServletResponse respuesta)
        throws IOException {
        try {
            String path = peticion.getPathInfo();
            if (path == null || !path.matches("/[^/]+"))
                throw new Validaciones.ErrorValidacion("El nombre de imagen no es válido");
            Path archivo = Imagen.resolver(path.substring(1));
            if (!Files.isRegularFile(archivo)) {
                JsonHttp.mensaje(respuesta, 404, "La imagen no existe");
                return;
            }
            String nombre = archivo.getFileName().toString().toLowerCase();
            String tipo = nombre.endsWith(".jpg") ? "image/jpeg"
                : nombre.endsWith(".png") ? "image/png" : "image/webp";
            respuesta.setStatus(200);
            respuesta.setContentType(tipo);
            respuesta.setContentLengthLong(Files.size(archivo));
            Files.copy(archivo, respuesta.getOutputStream());
        } catch (Validaciones.ErrorValidacion error) {
            JsonHttp.mensaje(respuesta, 400, error.getMessage());
        }
    }
}

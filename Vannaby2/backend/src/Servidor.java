import clientes.servlets.*;
import jakarta.servlet.http.HttpServlet;
import java.io.File;
import org.apache.catalina.Context;
import org.apache.catalina.filters.CorsFilter;
import org.apache.catalina.startup.Tomcat;
import org.apache.tomcat.util.descriptor.web.FilterDef;
import org.apache.tomcat.util.descriptor.web.FilterMap;
import productos.servlets.CatalogoServlet;
import productos.servlets.ImagenServlet;
import productos.servlets.InventarioServlet;
import productos.servlets.ProductoServlet;

public class Servidor {

    public static void main(String[] args) throws Exception {
        Tomcat tomcat = new Tomcat();
        tomcat.setPort(8083);
        tomcat.setBaseDir("target/tomcat");
        tomcat.getConnector().setProperty("address", System.getenv().getOrDefault("HTTP_BIND", "127.0.0.1"));

        File directorio = new File("target/webroot");
        directorio.mkdirs();
        Context contexto = tomcat.addContext("", directorio.getAbsolutePath());

        registrar(contexto, "/api/clientes/consultar", new ConsultarServlet());
        registrar(contexto, "/api/clientes/registrar", new RegistrarServlet());
        registrar(contexto, "/api/clientes/actualizar", new ActualizarServlet());
        registrar(contexto, "/api/clientes/eliminar", new EliminarServlet());
        registrar(contexto, "/api/clientes/direcciones/consultar",
            new clientes.direcciones.servlets.ConsultarServlet());
        registrar(contexto, "/api/clientes/direcciones/registrar",
            new clientes.direcciones.servlets.RegistrarServlet());
        registrar(contexto, "/api/clientes/direcciones/actualizar",
            new clientes.direcciones.servlets.ActualizarServlet());
        registrar(contexto, "/api/clientes/direcciones/eliminar",
            new clientes.direcciones.servlets.EliminarServlet());

        registrar(contexto, "/api/productos", new CatalogoServlet());
        registrar(contexto, "/api/productos/*", new ProductoServlet());
        registrar(contexto, "/api/productos/imagenes/*", new ImagenServlet());
        registrar(contexto, "/api/catalogos/codigos-postales",
            new catalogos.codigospostales.servlets.ConsultarServlet());
        registrar(contexto, "/api/catalogos/categorias",
            new catalogos.categorias.servlets.ConsultarServlet());
        registrar(contexto, "/api/produccion/stock-producto",
            new InventarioServlet());

        registrar(contexto, "/api/produccion/ingredientes/*",
            new almacen.servlets.IngredienteServlet());
        registrar(contexto, "/api/catalogos/unidades-medida",
            new catalogos.unidades.servlets.ConsultarServlet());

        registrar(contexto, "/api/directorio/proveedores/*",
            new compras.proveedores.servlets.ProveedorServlet());
        registrar(contexto, "/api/operaciones/compras/*",
            new compras.servlets.CompraServlet());

        registrar(contexto, "/api/clientes/gestion/*",
            new clientes.servlets.GestionServlet());

        registrar(contexto, "/api/clientes",
            new clientes.servlets.DirectorioServlet());
        registrar(contexto, "/api/operaciones/pedidos/*",
            new pedidos.servlets.PedidoServlet());
        contexto.addServletMappingDecoded("/api/ventas/pedidos",
            pedidos.servlets.PedidoServlet.class.getName());
        registrar(contexto, "/api/catalogos/estados-pedido",
            new catalogos.pedidos.EstadosServlet());
        registrar(contexto, "/api/catalogos/prioridades",
            new catalogos.pedidos.PrioridadesServlet());

        registrar(contexto, "/api/envios/*",
            new envios.servlets.EnvioServlet());
        registrar(contexto, "/api/envios/pedidos",
            new envios.servlets.CatalogosServlet());
        contexto.addServletMappingDecoded("/api/direcciones",
            envios.servlets.CatalogosServlet.class.getName());
        contexto.addServletMappingDecoded("/api/empleados",
            envios.servlets.CatalogosServlet.class.getName());

        registrar(contexto, "/api/empleados/login",
            new empleados.servlets.LoginServlet());

        registrar(contexto, "/api/usuarios",
            new usuarios.servlets.UsuarioServlet());
        contexto.addServletMappingDecoded("/api/usuarios/*",
            usuarios.servlets.UsuarioServlet.class.getName());

        registrar(contexto, "/api/pagos", new pagos.servlets.PagoServlet());
        registrar(contexto, "/api/pagos/resumen", new pagos.servlets.ResumenServlet());
        registrar(contexto, "/api/pagos/corte", new pagos.servlets.CorteServlet());

        registrar(contexto, "/api/mineria/*", new mineria.servlets.MineriaServlet());
        registrar(contexto, "/api/monitoreo/*",
            new monitoreo.servlets.MonitoreoServlet());

        registrar(contexto, "/api/recetas", new recetas.servlets.RecetaServlet());
        registrar(contexto, "/api/produccion", new produccion.servlets.ProduccionServlet());
        contexto.addServletMappingDecoded("/api/produccion/historial",
            produccion.servlets.ProduccionServlet.class.getName());

        registrar(contexto, "/api/*", new HttpServlet() {
            @Override
            protected void service(
                jakarta.servlet.http.HttpServletRequest req,
                jakarta.servlet.http.HttpServletResponse res
            ) throws java.io.IOException {
                http.JsonHttp.mensaje(res, 404, "Recurso no encontrado");
            }
        });

        configurarCors(contexto);
        tomcat.start();
        System.out.println("Vannaby Backend: http://localhost:8083");
        tomcat.getServer().await();
    }

    private static void registrar(Context contexto, String ruta, HttpServlet servlet) {
        String nombre = servlet.getClass().getName();
        Tomcat.addServlet(contexto, nombre, servlet);
        contexto.addServletMappingDecoded(ruta, nombre);
    }

    private static void configurarCors(Context contexto) {
        FilterDef filtro = new FilterDef();
        filtro.setFilterName("CORS");
        filtro.setFilterClass(CorsFilter.class.getName());
        filtro.setFilter(new CorsFilter());
        filtro.addInitParameter("cors.allowed.origins",
            "http://localhost:4200,http://127.0.0.1:4200");
        filtro.addInitParameter("cors.allowed.methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
        filtro.addInitParameter(
            "cors.allowed.headers",
            "Origin,Accept,Content-Type,Authorization,X-Requested-With,Access-Control-Request-Method,Access-Control-Request-Headers"
        );

        contexto.addFilterDef(filtro);

        FilterMap rutas = new FilterMap();
        rutas.setFilterName("CORS");
        rutas.addURLPattern("/api/*");
        contexto.addFilterMap(rutas);
    }
}

# Integración del frontend — Repostería Vannaby

**Fecha de integración:** 27 de noviembre de 2026.
**Rama de integración:** testDevelop.

## 1. Resultado de la integración

Se integraron los dos proyectos Angular desarrollados por los
integrantes del equipo de frontend en una sola aplicación.

El primer proyecto contenía los siguientes módulos:

- Clientes.
- Productos.
- Envíos.
- Pagos.

El segundo proyecto contenía:

- Almacén.
- Compras.
- Pedidos.
- Monitoreo.
- Inicio.
- Login.

Ambos proyectos presentaban diferencias en su organización interna,
dependencias, aplicación de estilos CSS, servicios, modelos y
mecanismos de comunicación HTTP.

La integración se realizó conservando ambas implementaciones,
sin reconstruir las ocho interfaces ni imponer una arquitectura
completamente nueva sobre el trabajo existente.

El resultado es una aplicación Angular con ocho módulos
administrativos y dos pantallas adicionales destinadas al
acceso y navegación general del sistema.

## 2. Ubicación del proyecto integrado

El proyecto Angular integrado se encuentra directamente en
la raíz del repositorio.

Las implementaciones anteriores permanecen disponibles
en el historial de Git, pero ya no forman parte de la
estructura actual del proyecto.

## 3. Estructura del proyecto resultante

    ProyectoVanabbyFrontend/
    ├── angular.json
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.spec.json
    ├── public/
    │   ├── favicon.ico
    │   └── vendor/
    │       └── bootstrap.min.css
    └── src/
        ├── app/
        │   ├── clientes/
        │   │   ├── components/
        │   │   ├── models/
        │   │   ├── services/
        │   │   ├── clientes.component.ts
        │   │   ├── clientes.component.html
        │   │   └── clientes.component.css
        │   ├── productos/
        │   │   ├── components/
        │   │   ├── models/
        │   │   ├── services/
        │   │   ├── productos.component.ts
        │   │   ├── productos.component.html
        │   │   └── productos.component.css
        │   ├── envios/
        │   │   ├── components/
        │   │   ├── models/
        │   │   ├── envios.component.ts
        │   │   ├── envios.component.html
        │   │   └── envios.component.css
        │   ├── pagos/
        │   │   ├── components/
        │   │   ├── models/
        │   │   ├── pagos.component.ts
        │   │   ├── pagos.component.html
        │   │   └── pagos.component.css
        │   ├── pages/
        │   │   ├── almacen/
        │   │   │   ├── components/
        │   │   │   ├── almacen.page.ts
        │   │   │   ├── almacen.page.html
        │   │   │   ├── almacen.page.css
        │   │   │   └── almacen.service.ts
        │   │   ├── compras/
        │   │   │   ├── components/
        │   │   │   ├── compras.page.ts
        │   │   │   ├── compras.page.html
        │   │   │   ├── compras.page.css
        │   │   │   └── compras.service.ts
        │   │   ├── pedidos/
        │   │   │   ├── components/
        │   │   │   ├── pedidos.page.ts
        │   │   │   ├── pedidos.page.html
        │   │   │   ├── pedidos.page.css
        │   │   │   └── pedidos.service.ts
        │   │   ├── monitoreo/
        │   │   │   ├── views/
        │   │   │   ├── monitoreo.page.ts
        │   │   │   ├── monitoreo.page.html
        │   │   │   ├── monitoreo.page.css
        │   │   │   ├── monitoreo.service.ts
        │   │   │   └── monitoreo.store.ts
        │   │   ├── inicio/
        │   │   └── login/
        │   ├── core/
        │   │   ├── api/
        │   │   ├── auth/
        │   │   ├── mock/
        │   │   ├── models/
        │   │   ├── utils/
        │   │   ├── bootstrap-css.service.ts
        │   │   ├── integration-style.service.ts
        │   │   ├── fecha-actual.pipe.ts
        │   │   └── vanabby.service.ts
        │   ├── shared/
        │   │   ├── base.css
        │   │   └── ui/
        │   ├── app.config.ts
        │   ├── app.routes.ts
        │   ├── app.ts
        │   ├── app.html
        │   └── app.css
        ├── environments/
        │   └── environment.ts
        ├── styles/
        │   ├── estructura.css
        │   └── modales.css
        ├── styles.css
        ├── index.html
        └── main.ts

El árbol representa la estructura principal del proyecto.
Los componentes secundarios y archivos internos de cada módulo
se mantienen dentro de sus respectivos directorios.

## 4. Diferencias entre las arquitecturas originales

### Clientes, Productos, Envíos y Pagos

Estos módulos utilizan una organización independiente por interfaz.

Los componentes, modelos y servicios se encuentran dentro del
directorio correspondiente a cada módulo.

La separación general es la siguiente:

- HTML: estructura y presentación de las vistas.
- CSS: diseño particular de cada interfaz.
- TypeScript: comportamiento, validaciones y control de componentes.
- components/: formularios, ventanas modales y componentes secundarios.
- models/: estructuras de datos utilizadas por cada módulo.
- services/: comunicación HTTP y operaciones sobre los datos,
  cuando han sido implementadas.

Los formularios utilizan principalmente Reactive Forms de Angular.

Clientes y Productos cuentan con servicios HTTP independientes.
Envíos y Pagos mantienen sus respectivas implementaciones y modelos.

Los archivos originales de estos cuatro módulos fueron conservados
sin modificaciones durante la integración.

### Almacén, Compras, Pedidos y Monitoreo

Estos módulos mantienen una arquitectura con infraestructura
centralizada y componentes compartidos.

Las páginas principales se encuentran dentro de src/app/pages/.

Los archivos .page.ts funcionan como componentes principales
que coordinan las vistas, servicios y operaciones de cada módulo.

Los componentes secundarios contienen formularios, tablas,
modales y otras secciones específicas.

Los modelos se encuentran centralizados en core/models/.
Las utilidades compartidas se encuentran en core/utils/.
Los servicios particulares permanecen dentro de cada módulo.

Monitoreo utiliza adicionalmente monitoreo.store.ts para
administrar el estado de sus distintas vistas.

Compras utiliza directamente AlmacenService, por lo que existe
una dependencia funcional entre ambos módulos.

La organización original se conservó para evitar modificar
innecesariamente sus importaciones y responsabilidades.

## 5. Infraestructura compartida

### core/api/

Contiene la infraestructura HTTP utilizada por las interfaces
incorporadas.

ApiService centraliza las operaciones de comunicación y permite
utilizar respuestas simuladas o solicitudes HTTP.

### core/auth/

Contiene la implementación provisional relacionada con la
identidad del usuario y sus permisos.

Su incorporación no representa una autenticación definitiva.

### core/models/

Contiene los modelos utilizados por Almacén, Compras, Pedidos,
Monitoreo y la infraestructura de autenticación.

Estos modelos no sustituyen a los modelos independientes de
Clientes, Productos, Envíos y Pagos.

### core/mock/

Contiene las respuestas y datos provisionales utilizados por
las interfaces incorporadas mientras no exista una conexión
definitiva con el backend.

### core/utils/

Contiene funciones reutilizables para el tratamiento de fechas,
direcciones, inventario y otras operaciones auxiliares.

### shared/ui/

Contiene componentes visuales reutilizables:

- VbShellComponent: estructura general de las pantallas.
- VbModalComponent: ventanas modales compartidas.
- VbConfirmComponent: confirmación de operaciones.

Estos componentes pertenecen principalmente a la arquitectura
de las interfaces incorporadas.

No sustituyen los componentes visuales de los otros cuatro módulos.

## 6. Dependencias y versiones

| Dependencia | Proyecto base | Proyecto incorporado |
|---|---|---|
| Angular Core | 22.3.0 | 22.2.4 |
| Angular CLI | 22.3.0 | 22.2.5 |
| Angular Build | 22.3.0 | 22.2.5 |
| TypeScript | 6.0.3 | 6.0.3 |
| RxJS | 7.8.2 | 7.8.2 |
| Bootstrap | No utilizado | 5.3.8 |
| Bootstrap Icons | No utilizado | 1.13.2 |
| @types/bootstrap | No utilizado | 5.2.11 |

Se conservaron las versiones de Angular del proyecto base.

Se incorporaron las dependencias adicionales necesarias para
ejecutar las interfaces que utilizan Bootstrap.

Las configuraciones de TypeScript eran equivalentes, por lo que
no fue necesario sustituirlas.

Los archivos JavaScript duplicados presentes en el proyecto
incorporado fueron excluidos. La compilación utiliza los archivos
fuente TypeScript correspondientes.

## 7. Integración de estilos CSS

Esta fue una de las principales incompatibilidades entre ambos
proyectos.

Clientes, Productos, Envíos y Pagos utilizan CSS propio y el
encapsulamiento predeterminado de componentes de Angular.

Almacén, Compras, Pedidos, Monitoreo, Inicio y Login utilizan
estilos compartidos y ViewEncapsulation.None en determinadas
pantallas.

La incorporación directa de esos estilos provocaría conflictos,
puesto que existen selectores globales y clases CSS compartidas
con propiedades diferentes.

Por ejemplo, ambos proyectos utilizan la clase .marca,
pero con distintas propiedades de distribución, dimensiones
y presentación.

También existen reglas globales aplicadas sobre body, botones,
enlaces, formularios y otros elementos HTML.

Para resolver esta incompatibilidad se delimitaron los estilos
incorporados mediante la clase:

    html.vanabby-integrated

El servicio encargado de administrar este mecanismo es:

    src/app/core/integration-style.service.ts

El servicio identifica la ruta activa y determina si corresponde
aplicar los estilos de las interfaces incorporadas.

Utiliza NavigationEnd y urlAfterRedirects para sincronizar
los estilos después de resolver la navegación.

Bootstrap se activa exclusivamente en:

- Inicio.
- Login.
- Almacén.

En las demás rutas se desactiva su hoja de estilos.

El servicio también contempla la limpieza de elementos residuales
de Bootstrap y notificaciones al cambiar de interfaz.

Las hojas de estilos originales ubicadas en src/styles/
permanecieron intactas.

IMPORTANTE:

La incorporación de nuevas reglas globales, la eliminación del
aislamiento o la modificación indiscriminada de los estilos
compartidos puede afectar interfaces pertenecientes al otro
grupo de desarrollo.

Cualquier modificación relacionada con CSS debe considerar
la convivencia de ambas implementaciones.

## 8. Integración de rutas

La aplicación utiliza un único enrutador Angular.

Las cuatro interfaces originales conservan la carga directa
de sus componentes.

Las interfaces incorporadas utilizan carga diferida mediante
loadComponent.

Ambos mecanismos coexisten dentro de:

    src/app/app.routes.ts

| Interfaz | Ruta |
|---|---|
| Inicio | /inicio |
| Login | /login |
| Clientes | /clientes |
| Productos | /productos |
| Envíos | /envios |
| Pagos | /pagos |
| Almacén | /almacen |
| Compras | /compras |
| Pedidos | /pedidos |
| Monitoreo | /monitoreo |

La ruta raíz redirige hacia Inicio.

Esta redirección permite conservar los enlaces originales
de los módulos que utilizaban href="/" sin modificar
sus plantillas HTML.

## 9. Modificaciones realizadas en Inicio y Login

Inicio fue adaptado para permitir el acceso a los ocho módulos
mediante el carrusel existente, distribuido en dos páginas.

Se conservaron su estructura general y mecanismo de navegación.

La identidad ficticia que se encontraba escrita directamente
en el HTML fue sustituida por una identificación provisional.

También fueron eliminados los productos destacados de ejemplo,
sus precios y las referencias demostrativas correspondientes.

La sección de productos destacados permanece como una sección
sin registros reales.

Login conserva su implementación provisional.

Actualmente permite acceder a Inicio, pero no representa
un proceso de autenticación validado por el backend.

## 10. Comunicación HTTP y generación de datos

La aplicación integrada conserva provideHttpClient() dentro de:

    src/app/app.config.ts

Actualmente coexisten dos mecanismos de comunicación HTTP.

### Servicios independientes

Clientes y Productos conservan sus propios servicios:

    src/app/clientes/services/clientes.service.ts
    src/app/productos/services/productos.service.ts

Sus modelos y formularios permanecen independientes de
la infraestructura incorporada.

Envíos y Pagos conservan sus modelos y mecanismos existentes
de tratamiento de datos.

### Infraestructura centralizada

Almacén, Compras, Pedidos y Monitoreo utilizan ApiService
y sus respectivos servicios particulares.

No se unificaron ambos mecanismos HTTP durante la integración,
puesto que todavía deben establecerse y comprobarse los
contratos definitivos del backend.

No se activaron interceptores ni guards globales.

Hacerlo sin comprobar su comportamiento podría afectar
las solicitudes HTTP de los módulos independientes.

## 11. Estado de los mocks

La configuración de los módulos incorporados mantiene:

    usarMock: true

Ubicada en:

    src/environments/environment.ts

Esto permite que las interfaces utilicen sus mecanismos
provisionales mientras se desarrolla la comunicación real.

Las operaciones simuladas no representan modificaciones
efectuadas sobre PostgreSQL.

La desactivación de los mocks deberá realizarse conforme
se implementen y comprueben los endpoints definitivos.

No debe asumirse que los endpoints provisionales existentes
coinciden necesariamente con la implementación del backend.

## 12. Archivos y configuraciones afectados por la integración

Los principales cambios se concentran en:

- package.json y package-lock.json.
- angular.json.
- src/index.html.
- src/app/app.ts.
- src/app/app.routes.ts.
- src/app/core/.
- src/app/shared/.
- src/app/pages/.
- src/environments/.
- public/vendor/.

Se añadió el servicio encargado del aislamiento CSS.

También se ajustaron los límites de compilación de Angular
después de comprobar el tamaño del proyecto integrado.

No se sustituyeron ni reorganizaron los directorios de
Clientes, Productos, Envíos y Pagos.

Sus archivos fueron comparados mediante Git contra el
estado anterior a la integración, sin encontrar diferencias.

## 13. Continuidad del desarrollo

Para continuar trabajando sobre un módulo debe utilizarse
su ubicación actual dentro del proyecto integrado.

| Módulo | Directorio principal |
|---|---|
| Clientes | src/app/clientes/ |
| Productos | src/app/productos/ |
| Envíos | src/app/envios/ |
| Pagos | src/app/pagos/ |
| Almacén | src/app/pages/almacen/ |
| Compras | src/app/pages/compras/ |
| Pedidos | src/app/pages/pedidos/ |
| Monitoreo | src/app/pages/monitoreo/ |
| Inicio | src/app/pages/inicio/ |
| Login | src/app/pages/login/ |

Las nuevas modificaciones deben conservar las responsabilidades
de los componentes, modelos y servicios existentes.

Las modificaciones sobre core/, shared/, app.config.ts,
app.routes.ts y los estilos compartidos deben considerar
sus efectos sobre los demás módulos.

No es necesario volver a integrar los proyectos originales
por separado.

El desarrollo posterior parte de esta aplicación integrada.

## 14. Pruebas y estado actual

Durante la integración se reportaron las siguientes pruebas:

- Compilación sin errores ni advertencias.
- Carga de las diez rutas.
- Navegación entre Inicio y los ocho módulos.
- Apertura y cierre de formularios y modales.
- Navegación entre las vistas de Monitoreo.
- Conservación de las cuatro interfaces originales.
- Desactivación de Bootstrap en las rutas correspondientes.

Posteriormente se identificó un problema de sincronización
de los estilos durante las redirecciones.

Se modificó integration-style.service.ts para utilizar
NavigationEnd y urlAfterRedirects.

La corrección fue comprobada mediante ejecución local.

Puede observarse un pequeño retardo visual durante algunas
transiciones entre interfaces.

La integración visual y estructural no representa la
finalización funcional del sistema.

## 15. Trabajo pendiente

- Definir y comprobar los endpoints reales del backend.
- Revisar las estructuras JSON de cada operación.
- Validar los modelos conforme a la base de datos.
- Sustituir progresivamente las respuestas simuladas.
- Implementar autenticación y autorización definitivas.
- Comprobar las operaciones CRUD contra el backend.
- Revisar el tratamiento de respuestas HTTP.
- Incorporar los recursos gráficos faltantes.

Clientes y Productos presentan un problema preexistente
al interpretar determinadas respuestas HTTP.

Se ha observado un código HTTP 200 acompañado de un
mensaje de fallo en la consulta.

La respuesta deberá analizarse para determinar si su
contenido corresponde al formato esperado por los servicios.

El logotipo utilizado en Login tampoco se encuentra entre
los recursos disponibles del proyecto incorporado.

## 16. Obtención y ejecución del proyecto

Repositorio:

https://github.com/VicenteMartinezGuzman/ProyectoVanabbyFrontend

Rama:

    testDevelop

Descargar el proyecto:

```bash
git clone --branch testDevelop \
    https://github.com/VicenteMartinezGuzman/ProyectoVanabbyFrontend.git

cd ProyectoVanabbyFrontend
npm ci
npm start
```

Dirección predeterminada:

    http://localhost:4200/

Compilación:

```bash
npm run build
```

El entorno utilizado durante la integración fue Node.js 24.18.0
y npm 11.16.0.

Las dependencias efectivas se encuentran registradas en
package-lock.json.

## 17. Alcance de esta actualización

Esta actualización reúne dos implementaciones independientes
en una sola aplicación Angular.

Se conservaron sus diferencias arquitectónicas internas,
se resolvieron las dependencias necesarias y se incorporaron
los mecanismos de navegación y aislamiento visual.

La siguiente etapa de desarrollo consiste en establecer
la comunicación funcional entre el frontend y el backend,
partiendo del trabajo existente en los ocho módulos.

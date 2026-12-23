# CLAUDE.md

Este archivo orienta a Claude Code (claude.ai/code) cuando trabaja con el código de este repositorio.

## Qué es

Una aplicación de demostración para **Carrosserie Centrale SA**, un taller de chapa y pintura suizo (Lausana); ver `requerimiento.txt`. Tiene dos vistas que comparten un mismo almacén de datos:

- **Atelier live**: un mapa 3D del taller hecho con three.js, con vehículos, personal, puestos, cabina de pintura y estanterías de stock.
- **Back-office**: un ERP de taller de carrocería con órdenes de reparación, presupuestos, siniestros con aseguradoras, planificación, CRM, piezas, pintura, vehículos de sustitución, facturación, fichaje de horas, calidad y parámetros.

Todo el texto de la interfaz está en francés (`fr-CH`) y sigue las convenciones suizas: CHF con separador de miles `de-CH`, IVA (TVA) del 8,1 %, redondeo a 5 céntimos (`round5`), QR-factura y matrículas suizas.

## Ejecución

El proyecto no tiene compilación, gestor de paquetes, linter ni tests. Toda la aplicación es un único archivo, `index.html`, de unos 650 KB y 4.260 líneas, muchas de ellas muy largas. Para ejecutarla, abre el archivo en un navegador o sirve la carpeta con un servidor estático (por ejemplo `python3 -m http.server`). Necesita conexión a internet: three.js 0.165 se carga desde jsDelivr mediante un `importmap` y la fuente Inter desde Google Fonts.

## Cómo trabajar en `index.html`

- No leas el archivo entero. Cada sección empieza con un banner `/* ===...=== */` con el título en la línea siguiente. Busca la sección con `grep -n` por su título o por `APP.register({ id: '<módulo>'` y lee solo ese rango de líneas.
- Hay líneas de varios cientos de caracteres. Al editar, ánclate en un fragmento único.

## Arquitectura

El archivo contiene estos bloques, en orden de carga:

1. **CSS**, en cuatro bloques `<style>`: variables comunes y barra superior, la estructura de la aplicación, estilos limitados a `#view-map` y estilos limitados a `.bo`. Las reglas de cada vista llevan su prefijo (`#view-map …` o `.bo …`) para que una vista nunca afecte a la otra. Mantén ese aislamiento.
2. **`window.CX`**: la capa de datos compartida y la única fuente de verdad.
   - El estado `CX.S` se guarda en `localStorage` con la clave `cc-demo-v2`.
   - **Todo cambio pasa por una acción `CX.*`** (`setStage`, `moveRO`, `saveQuote`, `payInvoice`, `receiveOrder`, …) o por las genéricas `upsert` / `remove` / `touch`. Las acciones llaman a `save()` y luego a `emit(evt)`. Cualquier evento distinto de `change` dispara también `change`.
   - Aquí se definen los datos de referencia:
     - `STAGES`: el flujo de trabajo de 14 etapas, de `rdv` a `facture`. Cada etapa tiene un índice `map` hacia una de las seis `MAP_STAGES`.
     - `SLOTS`: ubicaciones físicas (puestos P1–P6, `BOOTH` para la cabina, `BQ` para la cola de cabina, `RECV`, `PARK*`, `ROAD`, `OUT`).
     - `RESOURCES`, `ROLES`, `CAR_ZONES` y las operaciones de presupuesto (`OPS` E/I/L/DM/F, categorías de mano de obra T1–T3).
   - `setStage` llama a `autoSlot` para llevar el vehículo al lugar físico que corresponde a la nueva etapa. Cuando la cabina queda libre, el siguiente coche de `BQ` entra automáticamente.
   - Los datos derivados salen de `CX.alerts()` (la campana y las tareas del tablero) y de `CX.kpis()`.
3. **`window.UI`**: componentes compartidos (iconos, avisos, modal, avatares, matrícula suiza, etiqueta de aseguradora, dibujo del coche).
4. **`window.APP`**: la estructura de la aplicación. Gestiona el cambio entre Atelier y Back-office, el enrutado por hash (`#atelier`, `#bo/<idMódulo>`), la búsqueda global, la campana de alertas y el registro de módulos.
5. **`window.BO`**: la base común de los módulos del back-office: formateadores, tabla ordenable `BO.table`, formularios, `BO.drawer`, `BO.confirm`, vistas previas imprimibles y la QR-factura. También contiene la sincronización en vivo.
6. **Módulos del back-office**: una IIFE cada uno, entre `<!-- BO-MODULES:START -->` y `<!-- BO-MODULES:END -->`. Cada uno termina con `APP.register({ id, label, icon, group, order, render(el, params), badge() })`.
   - `group` debe ser uno de los `GROUPS` definidos en la sección APP.
   - `render` vacía y vuelve a dibujar `#bo-content` entero en cada refresco, así que debe ser idempotente. Guarda el estado de la interfaz (filtros, pestañas) en variables dentro del cierre del módulo o en `params`.
7. `APP.boot()`.
8. **El mapa 3D**: un **paquete de módulo ES minificado** de unos 110 KB. Su código fuente no está en el repositorio, así que edítalo solo con cambios pequeños y precisos. Se comunica con el resto únicamente a través de:
   - lecturas y acciones `CX.*`
   - `CX.on('change' | 'reset')`
   - `APP.focusHandlers`, `APP.onMode` y `APP.open`
   - `window.MAP_SEARCH`, que añade resultados a la búsqueda global

### Sincronización en vivo y sus consecuencias

- **El back-office se refresca solo.** `CX.on('change')` llama a `BO.schedule()`, que ejecuta `APP.refresh()` con retardo. El refresco espera mientras haya un modal abierto, un arrastre en curso o un campo de formulario con el foco. Los eventos `feed` y `progress` se ignoran.
- **El estado cambia por sí solo.** El mapa 3D ejecuta una historia guionizada: llegan vehículos, se mueven y se facturan mediante acciones CX con `source: 'story'`, y el mapa llama a `bumpProgress` periódicamente.
- **El reloj es simulado.** Empieza a las 09:41 al cargar la página y luego avanza en tiempo real (`CX.util.nowMin()` / `now()`).

### Atributos de navegación en el HTML del back-office

Estos atributos los gestionan listeners delegados en BO, así que el código de un módulo no necesita manejadores de clic propios para ellos:

- `data-open="módulo:id:pestaña"` abre un módulo del back-office.
- `data-map="tipo:id"` salta a esa entidad en la vista 3D.

Desde código, usa `APP.open(id, params)`, `APP.focus({type, id})` o `APP.showInMap(type, id)`.

### Datos de demostración (seed)

- `seed()` genera todos los datos con fechas relativas a hoy (`wd(n)`, `dt(off, 'HH:MM')`).
- **El paquete 3D tiene escritos a mano ids del seed**: vehículos `V*`, personal `E1`–`E9`, clientes `C*`, órdenes `R*`, `OR-24802` / `OR-24826`, puestos `P1`–`P6`. Renombrar o eliminar esos registros rompe el mapa.
- `CX.load()` vuelve a generar el seed si el estado guardado tiene `v !== 1` o `day !== today()`, así que los cambios solo duran el día en curso.
- **Después de editar `seed()`, los datos guardados ese mismo día ocultan el cambio.** Para verlo, usa Paramètres → Réinitialiser o ejecuta `localStorage.removeItem('cc-demo-v2')`.
- Si cambias la estructura del estado, sube `S.v` y la comprobación de versión en `load()`. La importación JSON de Paramètres también comprueba `v`.

### Convenciones de código

- Escapa con `esc()` (`CX.util.esc`) cualquier dato que insertes en una plantilla literal.
- Formatea importes y fechas con `CX.util` (`chf`, `chf2`, `chfK`, `fmtD`, `hm`) o con los formateadores `BO.*`.

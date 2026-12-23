# CLAUDE.md

Este archivo orienta a Claude Code (claude.ai/code) cuando trabaja con el código de este repositorio.

## Qué es

Una aplicación de demostración para **Carrosserie Centrale SA**, un taller de chapa y pintura suizo (Lausana); ver `requerimiento/requerimiento.txt` y la especificación de requisitos en `requerimiento/especificacion-de-requisitos.md`. Tiene dos vistas que comparten un mismo almacén de datos:

- **Atelier live**: un mapa 3D del taller hecho con three.js, con vehículos, personal, puestos, cabina de pintura y estanterías de stock.
- **Back-office**: un ERP de taller de carrocería con órdenes de reparación, presupuestos, siniestros con aseguradoras, planificación, CRM, piezas, pintura, vehículos de sustitución, facturación, fichaje de horas, calidad y parámetros.

La interfaz está disponible en francés (idioma de origen), inglés y español; ver [Internacionalización](#internacionalización-i18n). Sigue las convenciones suizas: CHF con separador de miles `de-CH` (en todos los idiomas), IVA (TVA) del 8,1 %, redondeo a 5 céntimos (`round5`), QR-factura y matrículas suizas. Está adaptada a escritorio, tableta y teléfono; ver [Adaptación móvil](#adaptación-a-tableta-y-móvil).

## Ejecución

El proyecto no tiene compilación, gestor de paquetes, linter ni tests. Toda la aplicación es un único archivo, `index.html`, de unos 880 KB y 6.800 líneas, muchas de ellas muy largas. El favicon va dentro, como SVG en una URI `data:`. Aparte solo está `apple-touch-icon.png` (180×180), el icono que se usa al añadir la app a la pantalla de inicio del teléfono. Para ejecutarla, abre el archivo en un navegador o sirve la carpeta con un servidor estático (por ejemplo `python3 -m http.server`). Necesita conexión a internet: three.js 0.165 se carga desde jsDelivr mediante un `importmap` y la fuente Inter desde Google Fonts.

## Cómo trabajar en `index.html`

- No leas el archivo entero. Cada sección empieza con un banner `/* ===...=== */` con el título en la línea siguiente. Busca la sección con `grep -n` por su título o por `APP.register({ id: '<módulo>'` y lee solo ese rango de líneas.
- Hay líneas de varios cientos de caracteres. Al editar, ánclate en un fragmento único.

## Arquitectura

El archivo contiene estos bloques, en orden de carga:

1. **CSS**, en cinco bloques `<style>`: variables comunes y barra superior, la estructura de la aplicación, estilos limitados a `#view-map`, estilos limitados a `.bo` y, al final, la adaptación a tableta y móvil (solo media queries). Las reglas de cada vista llevan su prefijo (`#view-map …` o `.bo …`) para que una vista nunca afecte a la otra. Mantén ese aislamiento.
   - Ojo con los nombres de clase genéricos: `.mdl` es el modal de `UI.modal` y también el nombre del modelo en las tarjetas del kanban (`.bo .orc .mdl`). Para el modal usa `.mdl-bg > .mdl`; la regla `.bo .orc .mdl` anula los estilos del modal (fondo, sombra, borde redondeado y animación).
2. **`window.I18N`**: traducción de la interfaz. Va antes que CX porque todo lo demás lo usa; ver [Internacionalización](#internacionalización-i18n).
3. **`window.CX`**: la capa de datos compartida y la única fuente de verdad.
   - El estado `CX.S` se guarda en `localStorage` con la clave `cc-demo-v2`.
   - **Todo cambio pasa por una acción `CX.*`** (`setStage`, `moveRO`, `saveQuote`, `payInvoice`, `receiveOrder`, …) o por las genéricas `upsert` / `remove` / `touch`. Las acciones llaman a `save()` y luego a `emit(evt)`. Cualquier evento distinto de `change` dispara también `change`.
   - Aquí se definen los datos de referencia:
     - `STAGES`: el flujo de trabajo de 14 etapas, de `rdv` a `facture`. Cada etapa tiene un índice `map` hacia una de las seis `MAP_STAGES`.
     - `SLOTS`: ubicaciones físicas (puestos P1–P6, `BOOTH` para la cabina, `BQ` para la cola de cabina, `RECV`, `PARK*`, `ROAD`, `OUT`).
     - `RESOURCES`, `ROLES`, `CAR_ZONES` y las operaciones de presupuesto (`OPS` E/I/L/DM/F, categorías de mano de obra T1–T3).
   - `setStage` llama a `autoSlot` para llevar el vehículo al lugar físico que corresponde a la nueva etapa. Cuando la cabina queda libre, el siguiente coche de `BQ` entra automáticamente.
   - Los datos derivados salen de `CX.alerts()` (la campana y las tareas del tablero) y de `CX.kpis()`.
4. **`window.UI`**: componentes compartidos (iconos, avisos, modal, avatares, matrícula suiza, etiqueta de aseguradora, dibujo del coche).
5. **`window.APP`**: la estructura de la aplicación. Gestiona el cambio entre Atelier y Back-office, el enrutado por hash (`#atelier`, `#bo/<idMódulo>`), la búsqueda global, la campana de alertas y el registro de módulos.
6. **`window.BO`**: la base común de los módulos del back-office: formateadores, tabla ordenable `BO.table`, formularios, `BO.drawer`, `BO.confirm`, vistas previas imprimibles y la QR-factura. También contiene la sincronización en vivo.
7. **Módulos del back-office**: una IIFE cada uno, entre `<!-- BO-MODULES:START -->` y `<!-- BO-MODULES:END -->`. Cada uno termina con `APP.register({ id, label, icon, group, order, render(el, params), badge() })`.
   - `group` debe ser uno de los `GROUPS` definidos en la sección APP.
   - `render` vacía y vuelve a dibujar `#bo-content` entero en cada refresco, así que debe ser idempotente. Guarda el estado de la interfaz (filtros, pestañas) en variables dentro del cierre del módulo o en `params`.
8. `APP.boot()`.
9. **Script «adaptation mobile (comportements)»**: el comportamiento móvil (búsqueda desplegable, menú lateral, lista replegable y reencuadre 3D). Ver [Adaptación móvil](#adaptación-a-tableta-y-móvil).
10. **El mapa 3D**: un **paquete de módulo ES minificado** de unos 110 KB. Su código fuente no está en el repositorio, así que edítalo solo con cambios pequeños y precisos. Se comunica con el resto únicamente a través de:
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
- Todo texto visible nuevo pasa por `I18N.t()` (interfaz) o `I18N.d()` (datos) y lleva su entrada en el diccionario; ver abajo.

## Internacionalización (i18n)

Sección `window.I18N`, antes del script de CX. Idiomas: `fr` (origen), `en` y `es`.

- **El texto francés es la clave.** `DICT` asocia `"texto francés": ["inglés", "español"]`. Si falta una traducción, se muestra el francés.
- **`I18N.t(texto, ...args)`** traduce texto de la interfaz. `{0}`, `{1}`… son valores, y cada uno pasa a su vez por `d()`. Ejemplo: `I18N.t('teinte {0} {1}', esc(code), esc(name))`.
- **`I18N.d(valor)`** traduce datos mostrados (estados, etapas, etiquetas, entradas del historial). Prueba en este orden: coincidencia exacta; sin espacios en los extremos; sin escapes HTML; con la primera letra en mayúscula; las claves con `{n}` como patrones; y por último trocea por ` · `, ` — `, ` → ` y ` / `. Si no encuentra nada, devuelve el valor sin cambios.
- **El estado `CX.S` sigue en francés.** Las comparaciones (`status === 'En réparation'`, etapas, roles…) usan las cadenas francesas. Traduce solo al mostrar, nunca al guardar ni al comparar.
- **Lo que no se traduce:** los nombres propios, los datos que escribe el usuario (líneas de presupuesto, notas, direcciones) y los valores de los campos editables. Las entradas de historial creadas durante la sesión se guardan en el idioma activo. La búsqueda global compara con los datos, que están en francés.
- **Elección del idioma:** `?lang=xx`, luego `localStorage['cc-lang']`, luego `navigator.languages` y, si nada encaja, `fr`. `I18N.set(l)` guarda la elección y recarga la página; lo usa el selector FR/EN/ES de la barra superior.
- **Traducción automática:** al cargar, `I18N.dom()` traduce el HTML estático (texto y atributos `title`, `placeholder` y `aria-label`). `UI.modal` y `BO.drawer` pasan su contenido por `d()`. `fillText`, `strokeText` y `measureText` del canvas están parcheados para pasar por `d()`, de modo que los rótulos 3D y los carteles del mapa se traducen solos.
- **Fechas y números:** `fmtDate`, `fmtD`, `BO.pct` y `BO.num` usan `I18N.locale` (`fr-CH`, `en-GB` o `es-ES`). Los importes CHF usan siempre `de-CH`.
- **Para añadir un texto:** escríbelo en francés con `I18N.t('…')` y añade la entrada a `DICT` con inglés y español. Las etiquetas cortas (pastillas, pestañas, la línea de seguimiento) deben seguir siendo cortas en los tres idiomas.
- El original solo en francés es el `index.html` del primer commit (`git show bd5091d:index.html`), y `.backup/i18n-tools/` contiene los scripts de la migración, que solo se ejecutó una vez. **No vuelvas a generar `index.html` con ellos**: perderías la adaptación móvil y los arreglos posteriores. La fuente es `index.html`.

## Adaptación a tableta y móvil

Se diseñó pensando primero en el móvil, porque muchos clientes entran desde el teléfono. En escritorio (más de 1180 px de ancho y más de 540 px de alto) el diseño es el original. La única excepción es la barra superior, que se compacta desde ≤1560 px para dejar sitio al selector de idioma.

- **CSS:** bloque «adaptation tablette & mobile», justo antes del `importmap`. Puntos de corte:
  - ≤1180: portátil pequeño o tableta en horizontal.
  - ≤900: tableta en vertical. El menú del back-office se convierte en cajón lateral (botón hamburguesa `#navbtn`), la búsqueda se despliega con `#sbtn` y los paneles del mapa pasan a la parte inferior.
  - ≤640: teléfono. Rejillas a una columna, drawers a pantalla completa y modales como hoja inferior.
  - ≤380 y ≤360: teléfonos pequeños.
  - `(max-height:540px) and (max-width:1180px)`: teléfono en horizontal. La ficha del vehículo va a la derecha y la lista abajo a la izquierda.
  - `(hover:none) and (pointer:coarse)`: pantallas táctiles. Muestra las ayudas táctiles del mapa y pone los campos a 16 px para que iOS no haga zoom al enfocarlos.
- **Script «adaptation mobile (comportements)»**, justo antes del mapa 3D:
  - abre y cierra la búsqueda y el menú lateral (este se cierra al navegar, también mediante un envoltorio de `APP.open`);
  - repliega la lista del mapa (`#view-map.bcol`, replegada por defecto en teléfono);
  - **reencuadra la cámara 3D** para que lo seleccionado quede en la zona visible entre los KPI, la ficha y los paneles inferiores. Mide esos paneles y anima un desplazamiento con `window.CCVIEW_APPLY(oy, ox)`. `window.CCVIEW_REFRAME()` lo recalcula. Si añades o mueves un panel flotante del mapa, revisa `target()` en ese script.
- **Parches en el paquete 3D minificado** (búscalos por estos nombres):
  - `__ccFov`: amplía el campo de visión vertical en pantallas verticales para que el taller quepa a lo ancho.
  - `__ccOff` / `CCVIEW_APPLY`: aplican el desplazamiento con `camera.setViewOffset`; `ia()` (resize) los llama.
  - Umbral de toque: 12 px con `pointerType === 'touch'` (5 px con ratón), para que un toque con el dedo seleccione en vez de arrastrar.
  - Sombras a 2048 px en punteros gruesos (4096 en escritorio) para aligerar la GPU del móvil.
  - Los controles táctiles de OrbitControls ya venían en el original: un dedo desplaza y dos dedos hacen zoom y giran.
- **Para probar:** usa la emulación de dispositivos del navegador (por ejemplo 390×844 en vertical y 844×390 en horizontal, con táctil activado) y comprueba que no haya desbordamiento horizontal fuera de los contenedores con scroll. Antes de entregar, compara en 1440×900 con el original.

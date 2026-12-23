# Carrosserie Centrale — Taller en vivo y back-office

Aplicación web de demostración para un taller de chapa y pintura en Lausana (Suiza). Sirve para seguir cada vehículo que entra al taller y saber en qué parte del proceso está, desde la cita hasta la factura.

**Demo:** https://mynhar.github.io/carrosserie-centrale/

Funciona en computadora, tableta y teléfono, en francés, inglés y español.

![Vista «Taller en vivo»: mapa 3D del taller con la ficha de un vehículo seleccionado](capturas/taller-en-vivo.png)

## Qué incluye

La aplicación tiene dos vistas, que trabajan sobre los mismos datos:

- **Taller en vivo**: un mapa 3D del taller con los vehículos, el personal, los puestos de trabajo, la cabina de pintura y el almacén. Al tocar un vehículo se abre su ficha con el cliente, el daño, el seguro, el presupuesto y los trabajos pendientes. Los coches se mueven por el taller según avanza su reparación. Hay una visita guiada con el botón ▶ (o la tecla `T`).
- **Back-office**: la gestión completa del taller.
  - **Dirección:** panel con indicadores, agenda del día y tareas pendientes.
  - **Taller:** recepción y citas, órdenes de reparación (tablero de 14 etapas con arrastrar y soltar), planificación, pintura, calidad y garantías.
  - **Comercial y seguros:** presupuestos, siniestros con aseguradoras, clientes y vehículos.
  - **Logística:** piezas y pedidos, vehículos de sustitución.
  - **Finanzas y equipo:** facturación con QR-factura suiza, fichaje y tiempos.
  - **Sistema:** parámetros, exportación e importación de datos.

Sigue las convenciones suizas: importes en CHF, IVA del 8,1 %, redondeo a 5 céntimos, QR-factura y matrículas suizas.

## Capturas

**Panel del back-office:** indicadores, flujo del taller por etapa, tareas del día y agenda.

![Panel del back-office](capturas/panel.png)

**Órdenes de reparación:** cada tarjeta es un vehículo. Al arrastrarla a otra etapa, el coche también se mueve en el mapa 3D.

![Tablero de órdenes de reparación](capturas/ordenes-de-reparacion.png)

**En el teléfono:** el mapa 3D con la ficha del vehículo y el panel del back-office.

<p align="center">
  <img src="capturas/movil-taller.png" width="300" alt="Mapa 3D en el teléfono con la ficha de un vehículo">
  &nbsp;&nbsp;
  <img src="capturas/movil-panel.png" width="300" alt="Panel del back-office en el teléfono">
</p>

## Cómo usarla

Abre la [demo](https://mynhar.github.io/carrosserie-centrale/). No hace falta instalar nada ni crear una cuenta.

- **Idioma:** usa el selector FR / EN / ES de la barra superior. También puedes añadir `?lang=es`, `?lang=en` o `?lang=fr` a la dirección. Si no eliges ninguno, se usa el idioma del navegador.
- **En el teléfono:** un dedo mueve el mapa, dos dedos hacen zoom y lo giran, y un toque selecciona un vehículo. La lista de puestos y vehículos se despliega tocando la barra inferior. Puedes añadir la app a la pantalla de inicio desde el menú del navegador.
- **Los datos son de demostración.** Se generan al abrir la app y se guardan solo en tu navegador. Cada día vuelven a empezar; para reiniciarlos antes, ve a Parámetros → Restablecer. El reloj de la demo empieza a las 09:41 y la actividad del taller avanza sola.

## Ejecutarla en local

No necesita compilación ni dependencias. Clona el repositorio y sirve la carpeta con cualquier servidor estático:

```sh
git clone https://github.com/mynhar/carrosserie-centrale.git
cd carrosserie-centrale
python3 -m http.server 8000
```

Después abre http://localhost:8000 en el navegador. Hace falta conexión a internet, porque three.js y la fuente Inter se cargan desde CDN.

## Tecnología

- HTML, CSS y JavaScript sin frameworks, en un único archivo.
- [three.js](https://threejs.org/) 0.165 para la vista 3D.
- Diseño adaptable, pensado primero para el teléfono.
- Traducción integrada (francés, inglés y español) sin librerías externas.

## Estructura del repositorio

| Archivo | Contenido |
| --- | --- |
| `index.html` | Toda la aplicación: estilos, datos, back-office y mapa 3D. |
| `apple-touch-icon.png` | Icono para la pantalla de inicio del teléfono. |
| `capturas/` | Capturas de pantalla de este README. |
| `CLAUDE.md` | Notas técnicas sobre la arquitectura y cómo modificar el código. |
| `LICENSE` | Licencia MIT. |
| `requerimiento/` | Requisitos del proyecto: el requerimiento original (`requerimiento.txt`) y la [especificación de requisitos](requerimiento/especificacion-de-requisitos.md). |
| `.backup/i18n-tools/` | Scripts que se usaron una vez para añadir las traducciones. |

Si vas a modificar el código, empieza por [CLAUDE.md](CLAUDE.md): explica cómo está organizado `index.html`, cómo fluyen los datos y cómo añadir textos traducidos.

## Licencia

Publicado bajo la [licencia MIT](LICENSE): puedes usar, copiar, modificar y distribuir el código libremente, incluso con fines comerciales, siempre que conserves el aviso de copyright y la licencia.

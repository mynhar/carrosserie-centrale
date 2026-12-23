# Especificación de requisitos de software
## Carrosserie Centrale — Taller en vivo y back-office

| | |
|---|---|
| **Versión del documento** | 1.2 |
| **Fecha** | 23 de diciembre de 2026 |
| **Producto descrito** | Aplicación de demostración, versión del commit `48cc2b2` |
| **Fuentes** | [`requerimiento.txt`](requerimiento.txt), el código de [`index.html`](../index.html) y el [README](../README.md) |

### Historial de cambios

| Versión | Fecha | Cambios |
|---|---|---|
| 1.0 | 23/12/2026 | Versión inicial. |
| 1.1 | 23/12/2026 | Se aplica la revisión del requerimiento original: se cierran las cuestiones C-02 (quién usa la aplicación desde el teléfono) y C-03 (tipo de taller), se retira el requisito propuesto RP-19 (portal de cliente) y se actualiza la trazabilidad. |
| 1.2 | 23/12/2026 | Se ajusta a la última revisión del requerimiento, que quita la frase «Muchos clientes entrarán desde el teléfono» y añade «La aplicación la usa el personal del taller, a menudo desde el teléfono». |

---

## Índice

1. [Introducción](#1-introducción)
2. [Descripción general](#2-descripción-general)
3. [Proceso de negocio: el ciclo de vida de una reparación](#3-proceso-de-negocio-el-ciclo-de-vida-de-una-reparación)
4. [Requisitos funcionales](#4-requisitos-funcionales)
5. [Reglas de negocio](#5-reglas-de-negocio)
6. [Requisitos de datos](#6-requisitos-de-datos)
7. [Requisitos de interfaces externas](#7-requisitos-de-interfaces-externas)
8. [Requisitos no funcionales](#8-requisitos-no-funcionales)
9. [Límites de la versión actual](#9-límites-de-la-versión-actual)
10. [Requisitos propuestos para una versión de producción](#10-requisitos-propuestos-para-una-versión-de-producción)
11. [Cuestiones abiertas](#11-cuestiones-abiertas)
12. [Trazabilidad con el requerimiento original](#12-trazabilidad-con-el-requerimiento-original)

---

## 1. Introducción

### 1.1 Propósito del documento

Este documento describe qué hace la aplicación Carrosserie Centrale, para qué sirve y qué le falta para usarse en un taller real. Está dirigido a:

- **La dirección del taller**, para validar que la aplicación responde a sus necesidades.
- **El responsable del proyecto**, para decidir el alcance de las próximas versiones.
- **El equipo de desarrollo y de pruebas**, como referencia del comportamiento esperado.

Los requisitos de las secciones 3 a 8 describen la aplicación **tal como funciona hoy**. La sección 10 propone los requisitos necesarios para pasar de la demostración a un producto en producción.

### 1.2 Alcance del producto

Carrosserie Centrale es una aplicación web para gestionar un **taller de chapa y pintura** (reparación de carrocerías tras un golpe, granizo u otro daño). El taller de referencia es Carrosserie Centrale SA, en Lausana (Suiza). Quedan fuera del alcance la mecánica general y la fabricación de carrocerías.

La aplicación cubre todo el recorrido de un vehículo por el taller, desde la cita hasta el cobro de la factura:

- seguimiento de cada vehículo y de la etapa de reparación en la que está;
- presupuestos y trámites con las aseguradoras;
- planificación de puestos, técnicos y cabina de pintura;
- piezas, stock y pedidos a proveedores;
- vehículos de sustitución para los clientes;
- facturación con QR-factura suiza y seguimiento de cobros;
- fichaje de horas del personal;
- control de calidad y garantías.

La versión actual es una **demostración**. Funciona en el navegador sin servidor, con datos de ejemplo y con una simulación que hace avanzar el taller por sí sola. Sus límites se detallan en la sección 9.

### 1.3 Definiciones y abreviaturas

| Término | Significado |
|---|---|
| **OR** | Orden de reparación. Representa la reparación de un vehículo concreto de un cliente. Es la entidad central del sistema. |
| **Etapa** | Cada uno de los 14 pasos por los que pasa una OR, desde la cita hasta la factura (sección 3). |
| **Puesto** | Lugar de trabajo del taller con elevador (P1 a P6). El P5 es la bancada. |
| **Bancada** | Banco de enderezado para reparar la estructura del vehículo (en francés, *marbre*). |
| **Cabina** | Cabina de pintura y secado al horno (60 °C). Solo cabe un vehículo a la vez. |
| **Peritaje** | Inspección del daño por el perito de la aseguradora, en el taller o a distancia. |
| **Siniestro** | Expediente abierto en una aseguradora por un accidente o daño. |
| **Franquicia** | Parte del coste de la reparación que paga el asegurado aunque el siniestro esté cubierto. |
| **Cesión de crédito** | Documento por el que el asegurado cede al taller su derecho a cobrar de la aseguradora (arts. 164 y siguientes del Código de Obligaciones suizo). Permite facturar directamente a la aseguradora. |
| **T1, T2, T3** | Categorías de mano de obra con tarifa propia: T1 mecánica y desmontaje, T2 chapa, T3 estructura, bancada y aluminio. |
| **Pequeño suministro** | Recargo por consumibles menores, calculado como un porcentaje de la mano de obra con un importe máximo. |
| **Ingredientes de pintura** | Coste de los materiales de pintura, calculado por hora de pintura. |
| **IVA** | Impuesto sobre el valor añadido (en Suiza, TVA). El tipo general es del 8,1 %. |
| **QR-factura** | Formato suizo de factura con un código QR de pago. Sustituye a los antiguos boletines de pago. |
| **QR-IBAN** | Número de cuenta especial que se usa en las QR-facturas con referencia. |
| **IDE** | Número de identificación de empresa suizo (CHE-…). |
| **TWINT** | Sistema de pago móvil muy extendido en Suiza. |
| **Anticipo** | Pago a cuenta que se pide al cliente antes de terminar la reparación. |
| **Flota** | Cliente empresa con varios vehículos y condiciones propias (garajes, empresas de *leasing*, flotas). |
| **CQ** | Control de calidad antes de entregar el vehículo. |
| **Taller en vivo** | Vista con el mapa 3D del taller. |
| **Back-office** | Vista de gestión con los 14 módulos administrativos. |
| **Datos de demostración** | Datos de ejemplo que la aplicación genera al abrirse (clientes, vehículos, OR, facturas…). |

### 1.4 Referencias

- [`requerimiento.txt`](requerimiento.txt): requisitos iniciales del proyecto.
- [`README.md`](../README.md): presentación del producto y modo de uso.
- [`CLAUDE.md`](../CLAUDE.md): notas técnicas sobre la arquitectura del código.
- Demo publicada: https://mynhar.github.io/carrosserie-centrale/

### 1.5 Cómo leer los requisitos

- Cada requisito tiene un identificador único: **RF** (funcional), **RN** (regla de negocio), **RD** (datos), **RI** (interfaz), **RNF** (no funcional) y **RP** (propuesto para producción).
- Todos los requisitos de las secciones 4 a 8 **están implementados** en la versión de demostración.
- Los requisitos **RP** de la sección 10 **no están implementados**. Llevan una prioridad: *Imprescindible*, *Importante* o *Deseable*.

---

## 2. Descripción general

### 2.1 Contexto del negocio

Un taller de chapa y pintura repara a la vez decenas de vehículos, cada uno en una fase distinta. En cada reparación intervienen varias personas (recepción, chapistas, pintores, almacén, administración) y varios terceros (el cliente, la aseguradora y su perito, los proveedores de piezas).

Los problemas típicos de este tipo de taller son:

- no saber en qué punto está cada vehículo sin ir a mirarlo;
- vehículos parados esperando una pieza, la aprobación de la aseguradora o un hueco en la cabina de pintura;
- clientes que llaman para preguntar por su coche, o vehículos terminados de los que el cliente no sabe nada;
- facturas a aseguradoras que se retrasan o no se reclaman;
- presupuestos y facturas calculados a mano, con errores.

### 2.2 Objetivos del producto

| ID | Objetivo |
|---|---|
| OBJ-1 | **Saber en todo momento qué vehículos hay en el taller, dónde están y en qué etapa de la reparación se encuentran.** Es el objetivo principal del requerimiento original. |
| OBJ-2 | Gestionar en un solo sistema todo el ciclo administrativo de una reparación: cita, presupuesto, aprobación de la aseguradora, piezas, trabajos, control de calidad, entrega, factura y cobro. |
| OBJ-3 | Detectar a tiempo los bloqueos y retrasos (piezas, aprobaciones, plazos, cobros) mediante alertas. |
| OBJ-4 | Aprovechar mejor los puestos, la cabina y las horas del personal. |
| OBJ-5 | Cumplir las convenciones suizas de facturación (CHF, IVA, redondeo, QR-factura). |
| OBJ-6 | Que el personal del taller pueda usarla desde el ordenador, la tableta o el teléfono. |

### 2.3 Perspectiva del producto

La aplicación tiene **dos vistas que trabajan sobre los mismos datos**:

```
            ┌──────────────────────────┐
            │     Datos compartidos    │
            │ (OR, clientes, facturas…)│
            └────────────┬─────────────┘
          ┌──────────────┴───────────────┐
┌─────────▼──────────┐       ┌───────────▼──────────┐
│  Taller en vivo    │◄─────►│     Back-office      │
│  (mapa 3D)         │ sync  │  (14 módulos)        │
│  Vista operativa   │       │  Vista de gestión    │
└────────────────────┘       └──────────────────────┘
```

- **Taller en vivo**: un mapa 3D del taller donde se ven los vehículos, el personal, los puestos, la cabina y el almacén. Sirve para ver el estado del taller de un vistazo.
- **Back-office**: el sistema de gestión, organizado en 6 grupos y 14 módulos.

Cualquier cambio en una vista se refleja al instante en la otra. Por ejemplo, si se mueve una OR a la etapa de pintura en el back-office, el vehículo se desplaza a la cabina en el mapa 3D.

### 2.4 Usuarios y actores

| Actor | Papel en el proceso | Uso previsto del sistema |
|---|---|---|
| Dirección / jefe de taller | Supervisa la actividad, la rentabilidad y la planificación. | Panel, indicadores, planificación, control de calidad. |
| Recepcionista | Atiende a los clientes, da citas, recibe los vehículos y los entrega. | Recepción y citas, clientes, vehículos de sustitución, facturación. |
| Chapista, mecatrónico, preparador, pintor, aprendiz | Hacen la reparación. | Fichaje de horas, órdenes de reparación, pintura. |
| Almacenero | Gestiona el stock y los pedidos. | Piezas y pedidos, pintura. |
| Administración | Factura y cobra. | Facturación, siniestros. |
| Cliente (particular o empresa) | Propietario del vehículo. | No usa el sistema. Recibe avisos y documentos. |
| Aseguradora y perito | Valoran el daño y aprueban el presupuesto. | No usan el sistema. Reciben presupuestos y facturas. |
| Proveedor | Suministra las piezas. | No usa el sistema. Recibe pedidos. |

> **Usuarios del sistema:** la aplicación la usa **solo el personal del taller**, a menudo desde el teléfono. Los clientes, las aseguradoras y los proveedores no acceden a ella.
>
> **Nota:** en la versión actual **no hay usuarios con inicio de sesión**. Los roles anteriores existen como **personal del taller** que se puede asignar a una OR o a un fichaje, pero cualquiera que abra la aplicación puede ver y modificar todo (sección 9).

### 2.5 Entorno de operación

- Navegador web actual con soporte de WebGL (Chrome, Edge, Firefox, Safari), en escritorio, tableta o teléfono.
- Conexión a internet para cargar la librería 3D (three.js 0.165) y la fuente tipográfica (Inter).
- No requiere instalación, servidor propio ni cuenta de usuario. Puede añadirse a la pantalla de inicio del teléfono.

### 2.6 Restricciones de diseño

- Toda la aplicación es **un único archivo HTML**, sin compilación ni dependencias instaladas.
- No hay servidor ni base de datos: los datos se guardan en el almacenamiento local del navegador.
- La vista 3D es un paquete ya compilado cuyo código fuente no está en el repositorio. Solo admite cambios pequeños.
- El texto de origen de la interfaz y de los datos es el francés.

### 2.7 Supuestos y dependencias

- Se supone un único taller con 6 puestos (uno de ellos con bancada), una zona de preparación con 2 plazas, una cabina de pintura con cola de espera, una zona de recepción y un aparcamiento.
- Se depende de los servicios externos jsDelivr (three.js) y Google Fonts (Inter). Si no están disponibles, la vista 3D no se carga.

---

## 3. Proceso de negocio: el ciclo de vida de una reparación

### 3.1 Las 14 etapas de una OR

Cada OR recorre estas etapas en orden. Cada etapa corresponde a una de las seis zonas que muestra el mapa 3D.

| N.º | Etapa | Zona del mapa | Qué ocurre |
|---|---|---|---|
| 1 | Cita | Recepción | El cliente tiene una cita para traer el vehículo. |
| 2 | Recepción / peritaje | Peritaje | Se recibe el vehículo y se registra su estado (kilometraje, combustible, daños, fotos, firma). |
| 3 | Presupuesto | Peritaje | Se valora la reparación. |
| 4 | Aprobación aseguradora / cliente | Peritaje | Se espera la aprobación del presupuesto. |
| 5 | Pedido de piezas | Carrocería | Se piden las piezas que faltan. |
| 6 | Desmontaje | Carrocería | Se desmontan las piezas dañadas. |
| 7 | Chapa / bancada | Carrocería | Se repara la chapa o la estructura. |
| 8 | Preparación | Pintura | Se lija y se prepara la superficie. |
| 9 | Pintura (cabina) | Pintura | Se pinta y se seca en la cabina. |
| 10 | Remontaje | Control | Se vuelven a montar las piezas. |
| 11 | Control de calidad | Control | Se revisa la reparación con una lista de 10 puntos. |
| 12 | Lavado | Control | Se limpia el vehículo. |
| 13 | Listo / entrega | Restitución | El vehículo está listo; se avisa al cliente. |
| 14 | Facturado | Restitución | Se entrega el vehículo y se emiten las facturas. |

### 3.2 Ubicaciones físicas

| Ubicación | Descripción |
|---|---|
| P1 a P6 | Puestos de trabajo con elevador. El P5 es la bancada de enderezado. |
| Zona de preparación | Zona de lijado con aspiración, 2 plazas. |
| Cabina | Cabina de pintura y secado. Un vehículo a la vez. |
| Cola de cabina | Vehículo en espera de entrar en la cabina. |
| Recepción | Zona donde se deja el vehículo al llegar. |
| Aparcamiento | Plazas para vehículos en espera o listos para entregar. |
| Carretera / fuera | El vehículo está en camino o ya no está en el taller. |

### 3.3 Automatismos del proceso

| Evento | Efecto automático |
|---|---|
| Una OR cambia de etapa | El vehículo se traslada a la ubicación que corresponde a la nueva etapa, si hay sitio. Si no lo hay, se muestra un aviso. |
| La cabina queda libre | El vehículo de la cola de cabina entra automáticamente. |
| Se registra la recepción del vehículo | La OR pasa a «Recepción / peritaje» y el vehículo se coloca en recepción o en el aparcamiento. |
| Se envía un presupuesto | La OR pasa a «Aprobación aseguradora / cliente». |
| Se aprueba el presupuesto o el siniestro | La OR pasa a «Pedido de piezas». |
| Se reciben todas las piezas pedidas para una OR | La OR deja de estar bloqueada por piezas. |
| Se valida el control de calidad | La OR pasa a «Lavado» y se registran fotos del después. |
| Se rechaza el control de calidad | La OR vuelve a «Remontaje» con la nota del defecto. |
| La OR pasa a «Facturado» | Se emiten las facturas (sección 5.3) y se registra la fecha de salida. |

---

## 4. Requisitos funcionales

### 4.1 Funciones generales

| ID | Requisito |
|---|---|
| RF-GEN-01 | El sistema debe permitir cambiar en cualquier momento entre la vista Taller en vivo y la vista Back-office. |
| RF-GEN-02 | Cada pantalla debe tener una dirección propia en el navegador, para poder volver a ella o compartirla (por ejemplo, `#bo/ros`). |
| RF-GEN-03 | El sistema debe ofrecer una búsqueda global que encuentre OR, clientes, vehículos (también por matrícula) y elementos del mapa 3D. |
| RF-GEN-04 | El sistema debe mostrar una campana de alertas con los asuntos pendientes, clasificados por urgencia (alta, media, baja). Cada alerta debe llevar al registro afectado. Los tipos de alerta se detallan en RN-13. |
| RF-GEN-05 | Cada módulo del menú debe mostrar un contador con sus asuntos pendientes (por ejemplo, OR con retraso o facturas vencidas). |
| RF-GEN-06 | Desde cualquier registro debe poderse abrir su ficha en el módulo correspondiente o ver su ubicación en el mapa 3D. |
| RF-GEN-07 | El sistema debe mantener un registro de actividad reciente (últimos 40 eventos): vehículo listo, pago recibido, piezas recibidas, etc. |
| RF-GEN-08 | Cada OR debe guardar un historial de todo lo que le ocurre: cambios de etapa, presupuestos, pagos, comunicaciones, fichajes. |
| RF-GEN-09 | El sistema debe permitir crear un **nuevo expediente** en un solo paso: cliente (existente o nuevo), vehículo y OR, con o sin cita. |
| RF-GEN-10 | El sistema debe permitir cambiar el idioma de la interfaz entre francés, inglés y español. |
| RF-GEN-11 | El sistema debe generar documentos imprimibles en formato A4: presupuesto, OR, factura con QR-factura, cesión de crédito y contrato de préstamo de vehículo. |

### 4.2 Taller en vivo (mapa 3D)

| ID | Requisito |
|---|---|
| RF-MAP-01 | El sistema debe mostrar un modelo 3D del taller con los puestos, la cabina, la zona de preparación, la recepción, el aparcamiento y las estanterías del almacén. |
| RF-MAP-02 | Cada vehículo con OR abierta debe aparecer en su ubicación física actual. |
| RF-MAP-03 | El personal del taller debe aparecer en el mapa. |
| RF-MAP-04 | Al seleccionar un vehículo, el sistema debe mostrar su ficha: cliente, daño, aseguradora, presupuesto, etapa, avance y trabajos pendientes. |
| RF-MAP-05 | El mapa debe mostrar una lista de puestos y vehículos que permita seleccionarlos. |
| RF-MAP-06 | El mapa debe mostrar indicadores clave del taller. |
| RF-MAP-07 | Los vehículos deben desplazarse en el mapa cuando cambia su etapa o su ubicación, también si el cambio se hace desde el back-office. |
| RF-MAP-08 | El sistema debe ofrecer una visita guiada del taller (botón ▶ o tecla `T`). |
| RF-MAP-09 | El mapa debe poder manejarse con ratón (arrastrar, girar, zoom) y con gestos táctiles (un dedo desplaza, dos dedos hacen zoom y giran, un toque selecciona). |
| RF-MAP-10 | Al seleccionar un elemento, la cámara debe encuadrarlo en la zona visible de la pantalla, sin que lo tapen los paneles. |

### 4.3 Panel (grupo Dirección)

| ID | Requisito |
|---|---|
| RF-PAN-01 | El panel debe mostrar los indicadores del taller: facturación sin IVA del mes, ocupación de los puestos, inmovilización media de los vehículos y parte de la facturación que pagan las aseguradoras. |
| RF-PAN-02 | El panel debe mostrar el flujo del taller: número de OR en cada etapa, con acceso directo al tablero de órdenes. |
| RF-PAN-03 | El panel debe mostrar la lista de tareas para hoy, a partir de las alertas, con un botón de acción en cada una (avisar al cliente, programar peritaje, reclamar, reclamar al proveedor, hacer el control de calidad, enviar recordatorio de pago…). |
| RF-PAN-04 | El panel debe mostrar la agenda del día y los próximos vencimientos. |
| RF-PAN-05 | El panel debe ofrecer accesos rápidos para crear un nuevo expediente y un nuevo presupuesto. |

### 4.4 Recepción y citas (grupo Taller)

| ID | Requisito |
|---|---|
| RF-REC-01 | El sistema debe mostrar una agenda por día y por semana con las recepciones, los peritajes y las entregas. |
| RF-REC-02 | El sistema debe permitir crear una cita haciendo doble clic en la hora elegida de la agenda. |
| RF-REC-03 | El sistema debe listar los vehículos que se esperan y todavía no se han recibido. |
| RF-REC-04 | El sistema debe permitir registrar la **recepción del vehículo**: kilometraje, nivel de combustible, esquema de daños sobre el dibujo del coche, fotos y firma del cliente en pantalla. En la demostración solo se guarda que el cliente firmó, no la imagen de la firma. |
| RF-REC-05 | El esquema de daños debe distinguir por zona del vehículo el tipo de daño: rayadura, abolladura, fisura o rotura, desconchón y granizo. |
| RF-REC-06 | El sistema debe mostrar las llegadas y salidas previstas del día. |
| RF-REC-07 | Desde la recepción debe poderse prestar un vehículo de sustitución al cliente. |

### 4.5 Órdenes de reparación (grupo Taller)

| ID | Requisito |
|---|---|
| RF-OR-01 | El sistema debe mostrar las OR en un **tablero de 14 columnas**, una por etapa, con una tarjeta por vehículo. |
| RF-OR-02 | El usuario debe poder cambiar la etapa de una OR arrastrando su tarjeta a otra columna. |
| RF-OR-03 | El sistema debe ofrecer también una vista de lista ordenable. |
| RF-OR-04 | El sistema debe permitir filtrar las OR por texto, aseguradora y técnico, y ocultar las ya terminadas. |
| RF-OR-05 | La ficha de una OR debe mostrar: una línea de tiempo con las etapas, los daños, los trabajos con su avance, los tiempos y puestos, las piezas, las fotos, el historial y los documentos. |
| RF-OR-06 | El usuario debe poder asignar y quitar técnicos de una OR. |
| RF-OR-07 | El usuario debe poder añadir trabajos a una OR y marcar su avance. |
| RF-OR-08 | El usuario debe poder avisar al cliente por SMS, correo electrónico, WhatsApp o llamada. La comunicación debe quedar en el historial del cliente y de la OR. |
| RF-OR-09 | El usuario debe poder pedir al cliente una opinión en Google después de la entrega. |
| RF-OR-10 | El sistema debe marcar como **retrasada** una OR cuya fecha prevista de entrega ya ha pasado sin que el vehículo esté listo. |

### 4.6 Planificación del taller (grupo Taller)

| ID | Requisito |
|---|---|
| RF-PLA-01 | El sistema debe mostrar la ocupación de cada puesto y de cada técnico en un diagrama de Gantt por horas (vista diaria) y la carga de trabajo semanal. |
| RF-PLA-02 | El usuario debe poder mover franjas y asignar OR pendientes arrastrándolas al diagrama. |
| RF-PLA-03 | El sistema debe avisar de las sobrecargas y de los solapamientos en un mismo puesto o técnico. |

### 4.7 Pintura (grupo Taller)

| ID | Requisito |
|---|---|
| RF-PIN-01 | El sistema debe mostrar la cola de la cabina de pintura, su estado y la planificación de los ciclos. |
| RF-PIN-02 | El sistema debe gestionar un catálogo de tintes y fórmulas por código de color. |
| RF-PIN-03 | El sistema debe mostrar el consumo de pintura por OR. |
| RF-PIN-04 | El sistema debe mostrar el stock de productos de pintura. |

### 4.8 Calidad y garantías (grupo Taller)

| ID | Requisito |
|---|---|
| RF-CAL-01 | El sistema debe ofrecer una **lista de comprobación de 10 puntos** antes de la entrega: ajustes y enrasados; tono y difuminados; ausencia de chorreones, granos o piel de naranja; luces e intermitentes; sensores y ayudas a la conducción calibrados; apriete de ruedas; prueba en carretera; limpieza interior y exterior; objetos personales devueltos y protecciones retiradas; fotos después de la reparación. |
| RF-CAL-02 | El usuario debe poder validar el control (la OR avanza a «Lavado») o rechazarlo con una nota (la OR vuelve a «Remontaje»). |
| RF-CAL-03 | El sistema debe registrar las reclamaciones de los clientes y los retoques, con su estado (en curso o resuelta). |
| RF-CAL-04 | El sistema debe listar las garantías de los trabajos que siguen vigentes. |

### 4.9 Presupuestos (grupo Comercial y seguros)

| ID | Requisito |
|---|---|
| RF-PRE-01 | El sistema debe permitir crear presupuestos línea a línea, por pieza y por tipo de operación: sustituir, reparar, pintar, desmontar y montar, o importe a tanto alzado. |
| RF-PRE-02 | Cada línea debe poder llevar horas de mano de obra (categoría T1, T2 o T3), horas de pintura, precio de la pieza, cantidad y descuento. |
| RF-PRE-03 | Una línea debe poder marcarse como **a cargo del cliente** (trabajo fuera del siniestro). |
| RF-PRE-04 | El sistema debe calcular automáticamente los totales según las reglas RN-01 a RN-06. |
| RF-PRE-05 | Un presupuesto debe pasar por los estados *Borrador*, *Enviado*, *Aprobado*, *Rechazado* y *Convertido*. |
| RF-PRE-06 | El usuario debe poder enviar el presupuesto al perito o a la aseguradora y registrar su aprobación (total o parcial, con importe) o su rechazo. |
| RF-PRE-07 | El usuario debe poder **convertir un presupuesto en OR**. La OR se crea con los trabajos del presupuesto, las horas previstas y una fecha de entrega calculada según las horas. |
| RF-PRE-08 | El sistema debe permitir filtrar los presupuestos: por tratar, todos, aprobados, convertidos y rechazados. |

### 4.10 Siniestros y seguros (grupo Comercial y seguros)

| ID | Requisito |
|---|---|
| RF-SIN-01 | El sistema debe gestionar los expedientes de siniestro por aseguradora, con número de siniestro, cobertura y franquicia. |
| RF-SIN-02 | El usuario debe poder programar el peritaje (fecha, hora, perito, en el taller o a distancia). La cita debe aparecer en la agenda. |
| RF-SIN-03 | El usuario debe poder registrar la decisión de la aseguradora: aprobado, aprobado parcialmente (con importe) o rechazado. |
| RF-SIN-04 | El sistema debe comparar el importe aprobado con el importe presupuestado. |
| RF-SIN-05 | El sistema debe generar el documento de **cesión de crédito** para que lo firme el asegurado. |
| RF-SIN-06 | El sistema debe calcular la parte que paga el cliente (franquicia y trabajos fuera del siniestro). |
| RF-SIN-07 | El sistema debe permitir filtrar los siniestros: abiertos, declarados, en peritaje, aprobados, parciales, rechazados y todos. |

### 4.11 Clientes y vehículos (grupo Comercial y seguros)

| ID | Requisito |
|---|---|
| RF-CRM-01 | El sistema debe gestionar clientes particulares y empresas, con sus datos de contacto. |
| RF-CRM-02 | El sistema debe gestionar flotas y socios (garajes, empresas de *leasing*, flotas de empresa) con condiciones propias, como el plazo de pago. |
| RF-CRM-03 | El sistema debe gestionar el parque de vehículos con matrícula suiza, marca, modelo y kilometraje. |
| RF-CRM-04 | El sistema debe gestionar recordatorios a los clientes: inspección técnica, retoques en garantía, cambio de neumáticos y petición de opinión en Google. |
| RF-CRM-05 | La ficha del cliente debe mostrar su historial de comunicaciones y sus estadísticas. |
| RF-CRM-06 | El sistema debe permitir exportar la lista de clientes en formato CSV. |

### 4.12 Piezas y pedidos (grupo Logística)

| ID | Requisito |
|---|---|
| RF-PIE-01 | El sistema debe gestionar el stock de piezas habituales, pintura y consumibles, con stock mínimo y su estado (sección 5.5). |
| RF-PIE-02 | El sistema debe permitir hacer pedidos a proveedores, vinculados o no a una OR. |
| RF-PIE-03 | El sistema debe destacar los pedidos con retraso e indicar que los vehículos afectados siguen parados. |
| RF-PIE-04 | Al **recibir un pedido**, el sistema debe sumar las piezas al stock, reservarlas para la OR correspondiente y desbloquear la OR si ya no espera ninguna otra pieza. |
| RF-PIE-05 | El usuario debe poder corregir el stock manualmente indicando el motivo. |
| RF-PIE-06 | El sistema debe gestionar el catálogo de proveedores. |

### 4.13 Vehículos de sustitución (grupo Logística)

| ID | Requisito |
|---|---|
| RF-SUS-01 | El sistema debe gestionar la flota de vehículos de cortesía y su disponibilidad (disponible o prestado). |
| RF-SUS-02 | El sistema debe mostrar un calendario de préstamos. |
| RF-SUS-03 | El sistema debe gestionar el contrato de préstamo: kilometraje y combustible a la entrega y a la devolución, estado del vehículo, observaciones e importe cobrado. |
| RF-SUS-04 | El sistema debe avisar cuando un vehículo prestado no se ha devuelto en la fecha prevista. |

### 4.14 Facturación (grupo Finanzas y equipo)

| ID | Requisito |
|---|---|
| RF-FAC-01 | El sistema debe gestionar tres tipos de factura: a la aseguradora, al cliente y de anticipo. |
| RF-FAC-02 | El sistema debe listar las OR terminadas que faltan por facturar. |
| RF-FAC-03 | El sistema debe emitir automáticamente las facturas de una OR al pasar a «Facturado», repartiendo el importe entre aseguradora y cliente y descontando los anticipos (RN-08 y RN-09). |
| RF-FAC-04 | El usuario debe poder registrar cobros totales o parciales, indicando el medio de pago. |
| RF-FAC-05 | El sistema debe mostrar una vista previa de la **QR-factura suiza**. |
| RF-FAC-06 | El sistema debe gestionar los recordatorios de pago de las facturas vencidas (RN-11). |
| RF-FAC-07 | El sistema debe permitir filtrar las facturas por tipo (aseguradora, cliente, anticipo) y por estado (abiertas, vencidas, pagadas, todas). |
| RF-FAC-08 | El sistema debe permitir exportar las facturas. |

### 4.15 Fichaje y tiempos (grupo Finanzas y equipo)

| ID | Requisito |
|---|---|
| RF-TIE-01 | El sistema debe registrar las horas de cada técnico en cada OR, indicando el tipo de trabajo: desmontaje, chapa y bancada, preparación, pintura, o remontaje y mecánica. |
| RF-TIE-02 | El sistema debe mostrar una tabla semanal de horas por técnico. |
| RF-TIE-03 | El sistema debe calcular la **eficiencia**: horas facturadas frente a horas trabajadas. |
| RF-TIE-04 | El responsable debe poder validar los fichajes, uno a uno o varios a la vez. |
| RF-TIE-05 | El sistema debe mostrar en tiempo real qué técnicos están fichados y en qué trabajo. |

### 4.16 Parámetros (grupo Sistema)

| ID | Requisito |
|---|---|
| RF-PAR-01 | El sistema debe permitir modificar los datos de la empresa: razón social, dirección, teléfono, correo, número IDE, IBAN, QR-IBAN, banco y enlace de opiniones de Google. Estos datos aparecen en presupuestos, facturas, QR-facturas y contratos. |
| RF-PAR-02 | El sistema debe permitir modificar las tarifas por hora (T1, T2, T3 y pintura), los ingredientes de pintura, el porcentaje y el importe máximo del pequeño suministro, el tipo de IVA, el plazo de pago, la duración de la garantía y las horas productivas por técnico y día. |
| RF-PAR-03 | El sistema debe mostrar un presupuesto de ejemplo recalculado con las tarifas actuales. |
| RF-PAR-04 | El sistema debe permitir **exportar** todos los datos a un archivo JSON e **importarlos** desde él. |
| RF-PAR-05 | El sistema debe permitir **restablecer** los datos de demostración, previa confirmación. |

---

## 5. Reglas de negocio

### 5.1 Importes y redondeo

| ID | Regla |
|---|---|
| RN-01 | Los importes se expresan en francos suizos (CHF), con el apóstrofo como separador de miles (formato suizo), sea cual sea el idioma. |
| RN-02 | Los totales se redondean a 5 céntimos, como es habitual en Suiza. |
| RN-03 | El IVA se aplica al tipo configurado, por defecto el 8,1 %. |

### 5.2 Cálculo del presupuesto

| ID | Regla |
|---|---|
| RN-04 | **Mano de obra** = horas × tarifa de su categoría. Tarifas por defecto: T1 118, T2 132 y T3 148 CHF/h. |
| RN-05 | **Pintura** = horas de pintura × (tarifa de pintura + ingredientes). Valores por defecto: 128 CHF/h y 46 CHF/h. |
| RN-06 | **Piezas** = precio × cantidad × (1 − descuento). **Pequeño suministro** = 3 % de la mano de obra y la pintura, con un máximo de 85 CHF. El total sin IVA suma mano de obra, pintura, ingredientes, piezas, importes a tanto alzado y pequeño suministro. |

### 5.3 Reparto entre aseguradora y cliente

| ID | Regla |
|---|---|
| RN-07 | Si el siniestro está cubierto, la aseguradora paga el total con IVA menos la franquicia y menos los trabajos marcados como «a cargo del cliente». |
| RN-08 | Si la aprobación es parcial, la parte de la aseguradora no puede superar el importe aprobado. El cliente paga el resto. |
| RN-09 | Al facturar, el sistema emite: una factura a la aseguradora (con mención de la cesión de crédito) si le corresponde pagar algo, y una factura al cliente por la franquicia y los trabajos fuera del siniestro, descontando los anticipos ya pagados. Sin siniestro, todo se factura al cliente. |
| RN-10 | **Plazos de pago:** 30 días para las aseguradoras; para los clientes, el plazo configurado (30 días por defecto) o el plazo propio de la flota; 10 días para los anticipos. En la demostración, la parte de un cliente particular se considera cobrada (tarjeta o TWINT) en el momento de la entrega. |

### 5.4 Recordatorios de pago

| ID | Regla |
|---|---|
| RN-11 | Secuencia de recordatorios de una factura vencida: primer recordatorio → 10 días → segundo recordatorio con gastos de 20 CHF → 10 días → requerimiento formal de pago. A las aseguradoras se les reclama primero por correo electrónico al servicio de siniestros. |

### 5.5 Stock

| ID | Regla |
|---|---|
| RN-12 | El estado de una pieza en stock es: *Agotado* si la cantidad es 0 y no hay pedido en curso; *Pedido* si la cantidad es 0 pero hay un pedido en curso; *Reservado* si toda la cantidad está reservada para OR; *Stock bajo* si la cantidad no supera el mínimo; *En stock* en los demás casos. |

### 5.6 Alertas

| ID | Regla |
|---|---|
| RN-13 | El sistema genera estas alertas: **Urgencia alta:** vehículo listo sin avisar al cliente; OR con retraso; piezas con retraso; aprobación pendiente desde hace 2 días o más. **Urgencia media:** peritaje sin programar; aprobación de la aseguradora o del cliente pendiente; control de calidad por hacer; factura vencida; vehículo de sustitución sin devolver; reclamación abierta. **Urgencia baja:** stock bajo o agotado sin pedido en curso. |

### 5.7 Numeración y garantía

| ID | Regla |
|---|---|
| RN-14 | Las facturas se numeran como `F-AAAA-NNNN`, los pedidos como `CMD-AAAA-N` y los presupuestos como `D-NNNNN`, de forma correlativa. |
| RN-15 | Los trabajos tienen una garantía de 24 meses por defecto (configurable). |

---

## 6. Requisitos de datos

### 6.1 Entidades principales

| Entidad | Descripción | Relaciones principales |
|---|---|---|
| Empresa | Datos del taller, tarifas y condiciones. | — |
| Cliente | Particular o empresa; historial de comunicaciones. | Tiene vehículos, OR, facturas. |
| Vehículo | Matrícula, marca, modelo, kilometraje. | Pertenece a un cliente. |
| Aseguradora | Compañía de seguros. | Tiene siniestros. |
| Siniestro | Expediente de seguro: cobertura, franquicia, peritaje, decisión. | Une cliente, vehículo, aseguradora y OR. |
| Presupuesto | Líneas de valoración y estado. | Vinculado a una OR y, en su caso, a un siniestro. |
| OR | Etapa, ubicación, trabajos, técnicos, fechas, fotos, control de calidad, historial. | Une cliente, vehículo, presupuesto, siniestro, pedidos, facturas. |
| Cita | Recepción, peritaje o entrega en la agenda. | Vinculada a una OR. |
| Pieza | Artículo en stock: referencia, cantidad, mínimo, reservas. | — |
| Proveedor | Distribuidor de piezas. | Recibe pedidos. |
| Pedido | Líneas, estado, fecha prevista de llegada. | Vinculado a un proveedor y, en su caso, a una OR. |
| Pintura | Tintes, fórmulas y consumo. | Vinculada a OR. |
| Vehículo de cortesía y préstamo | Flota de sustitución y contratos de préstamo. | El préstamo une cliente, vehículo de cortesía y OR. |
| Factura y pago | Tipo, pagador, importes, vencimiento, recordatorios, cobros. | Vinculada a una OR. |
| Fichaje | Horas de un técnico en una OR. | Une personal y OR. |
| Personal | Empleado con rol y coste por hora. | Se asigna a OR y fichajes. |
| Recordatorio | Aviso programado al cliente. | Vinculado a cliente y vehículo. |
| Reclamación | Queja o retoque. | Vinculada a cliente y OR. |

### 6.2 Requisitos sobre los datos

| ID | Requisito |
|---|---|
| RD-01 | Todos los cambios de datos deben pasar por una capa común que guarde el estado y avise a las dos vistas, para que se mantengan sincronizadas. |
| RD-02 | Los datos se guardan en el almacenamiento local del navegador. |
| RD-03 | Al abrir la aplicación por primera vez cada día, los datos de demostración se generan de nuevo con fechas relativas a ese día. |
| RD-04 | Los datos de la aplicación (estados, etapas) se guardan siempre en francés; la traducción se aplica solo al mostrarlos. |
| RD-05 | El archivo de exportación JSON incluye un número de versión. La importación rechaza archivos de una versión distinta. |

---

## 7. Requisitos de interfaces externas

| ID | Requisito |
|---|---|
| RI-01 | **Interfaz de usuario:** interfaz web con barra superior (cambio de vista, búsqueda, alertas, idioma), menú lateral de módulos agrupados, tablas ordenables, formularios, paneles laterales y ventanas modales. |
| RI-02 | **Matrículas:** las matrículas se muestran con el aspecto de una matrícula suiza. |
| RI-03 | **Impresión:** los documentos se generan en formato A4 con la cabecera de la empresa. |
| RI-04 | **QR-factura:** la factura incluye la sección de pago con código QR según el formato suizo. |
| RI-05 | **Hardware:** ratón y teclado en escritorio; pantalla táctil en tableta y teléfono. |
| RI-06 | **Software externo:** three.js 0.165 (desde jsDelivr) y la fuente Inter (desde Google Fonts). |
| RI-07 | **Comunicaciones:** la versión actual **no se conecta** con ningún sistema externo. Los avisos a clientes (SMS, correo, WhatsApp, llamada) y las peticiones de opinión se **registran en el historial, pero no se envían**. |

---

## 8. Requisitos no funcionales

### 8.1 Adaptación a dispositivos

| ID | Requisito |
|---|---|
| RNF-01 | La aplicación debe diseñarse **pensando primero en el teléfono**, porque el personal del taller entrará a menudo desde él. |
| RNF-02 | La aplicación debe adaptarse a estos anchos de pantalla: escritorio (más de 1180 px), portátil pequeño o tableta horizontal (hasta 1180 px), tableta vertical (hasta 900 px), teléfono (hasta 640 px) y teléfonos pequeños (hasta 380 px y 360 px). También al teléfono en horizontal. |
| RNF-03 | En escritorio, el diseño debe mantenerse igual que el original. |
| RNF-04 | En tableta vertical y teléfono, el menú del back-office debe abrirse como un cajón lateral y la búsqueda debe desplegarse con un botón. |
| RNF-05 | En teléfono, las rejillas deben pasar a una columna, los paneles laterales deben ocupar toda la pantalla y las ventanas modales deben abrirse desde abajo. |
| RNF-06 | No debe haber desplazamiento horizontal de la página, salvo dentro de los contenedores pensados para ello (por ejemplo, el tablero de OR). |
| RNF-07 | En pantallas táctiles, los campos de texto deben tener 16 px para que iOS no amplíe la página al tocarlos, y un toque con el dedo debe seleccionar en lugar de arrastrar. |

### 8.2 Idiomas

| ID | Requisito |
|---|---|
| RNF-08 | La interfaz debe estar disponible en francés (idioma original), inglés y español. |
| RNF-09 | El idioma se elige en este orden: parámetro `?lang=` en la dirección, última elección guardada, idioma del navegador y, por defecto, francés. |
| RNF-10 | Las fechas y los números deben seguir el formato del idioma elegido. Los importes en CHF siempre siguen el formato suizo. |
| RNF-11 | Los nombres propios y los datos escritos por el usuario no se traducen. |

### 8.3 Rendimiento

| ID | Requisito |
|---|---|
| RNF-12 | Las vistas deben actualizarse solas al cambiar los datos, sin recargar la página. La actualización espera si el usuario está escribiendo, arrastrando o tiene una ventana abierta, para no interrumpirle. |
| RNF-13 | En dispositivos táctiles, la calidad de las sombras 3D se reduce (2048 px en lugar de 4096 px) para no sobrecargar la tarjeta gráfica del teléfono. |

### 8.4 Seguridad

| ID | Requisito |
|---|---|
| RNF-14 | Todo dato insertado en la página debe escaparse para evitar la inyección de código HTML. |
| RNF-15 | Los datos no salen del navegador del usuario. |

### 8.5 Mantenibilidad y portabilidad

| ID | Requisito |
|---|---|
| RNF-16 | La aplicación debe funcionar sin compilación ni instalación de dependencias, abriendo el archivo o sirviendo la carpeta con cualquier servidor estático. |
| RNF-17 | Los estilos de cada vista deben estar aislados para que una vista no afecte a la otra. |
| RNF-18 | Cada módulo del back-office debe ser independiente y registrarse en la estructura común. |
| RNF-19 | Todo texto visible nuevo debe tener traducción en los tres idiomas. |

### 8.6 Demostración

| ID | Requisito |
|---|---|
| RNF-20 | La aplicación debe simular la actividad de un taller: un reloj que empieza a las 09:41 y avanza en tiempo real, y vehículos que llegan, avanzan de etapa y se facturan solos. |

---

## 9. Límites de la versión actual

La versión actual es una **demostración comercial**. No está preparada para la operación real de un taller por estas razones:

| Límite | Consecuencia |
|---|---|
| No hay servidor ni base de datos compartida. | Cada navegador tiene su propia copia de los datos. Dos personas no pueden trabajar sobre la misma información. |
| Los datos se reinician cada día. | No se conserva nada de forma permanente. |
| No hay inicio de sesión ni permisos. | Cualquiera que abra la aplicación puede ver y modificar todo, incluidos los datos financieros. |
| No hay registro de quién hace cada cambio. | El historial no permite auditar las acciones. |
| Los avisos a clientes no se envían. | Los SMS, correos y mensajes solo quedan registrados en el historial. |
| No hay conexión con sistemas externos. | No se intercambian datos con aseguradoras, plataformas de peritaje, proveedores, contabilidad ni banco. Los cobros de las QR-facturas no se concilian automáticamente. |
| La actividad está simulada. | Los vehículos avanzan solos según un guion, no según el trabajo real. |
| Depende de servicios externos (CDN). | Sin internet, o si el CDN falla, la vista 3D no se carga. |
| El mapa 3D está hecho para este taller. | La distribución de puestos y algunos registros del mapa son fijos; adaptarlo a otro taller requiere desarrollo. |

---

## 10. Requisitos propuestos para una versión de producción

Estos requisitos **no están implementados**. Son los necesarios para usar la aplicación en un taller real.

| ID | Requisito | Prioridad |
|---|---|---|
| RP-01 | Los datos deben guardarse en un servidor con base de datos, de forma permanente y compartida por todos los usuarios. | Imprescindible |
| RP-02 | Los cambios de un usuario deben verse en tiempo real en las pantallas de los demás. | Imprescindible |
| RP-03 | Cada usuario debe identificarse con su cuenta. | Imprescindible |
| RP-04 | El acceso debe limitarse según el rol (por ejemplo, un técnico no ve la facturación). | Imprescindible |
| RP-05 | El sistema debe registrar quién hizo cada cambio y cuándo. | Imprescindible |
| RP-06 | Deben hacerse copias de seguridad automáticas con posibilidad de restaurarlas. | Imprescindible |
| RP-07 | La simulación y el reinicio diario de datos deben desactivarse en producción. | Imprescindible |
| RP-08 | El tratamiento de datos personales debe cumplir la Ley Federal de Protección de Datos suiza (nLPD): información a los clientes, derecho de acceso y de supresión, y medidas de seguridad. | Imprescindible |
| RP-09 | Las facturas y los documentos contables deben conservarse durante 10 años, como exige el Código de Obligaciones suizo. | Imprescindible |
| RP-10 | Los avisos a clientes (SMS, correo electrónico) deben enviarse de verdad a través de un proveedor de mensajería. | Importante |
| RP-11 | Los cobros de las QR-facturas deben conciliarse con los extractos del banco (archivos camt.054). | Importante |
| RP-12 | Las facturas y los cobros deben exportarse al programa de contabilidad. | Importante |
| RP-13 | Los presupuestos deben poder intercambiarse con las plataformas de valoración usadas por las aseguradoras suizas (por ejemplo, Audatex o GT Motive). | Importante |
| RP-14 | Las fotos de recepción y de control de calidad deben poder tomarse con la cámara del teléfono y guardarse en el servidor. | Importante |
| RP-15 | La imagen de la firma del cliente en la recepción y en los contratos debe guardarse junto al documento firmado. | Importante |
| RP-16 | La distribución del taller (puestos, cabinas, zonas) debe poder configurarse sin programar. | Deseable |
| RP-17 | Las librerías y fuentes deben servirse desde el propio servidor, sin depender de un CDN externo. | Deseable |
| RP-18 | La interfaz debe estar disponible también en alemán e italiano, los otros idiomas oficiales de Suiza. | Deseable |

---

## 11. Cuestiones abiertas

Estas cuestiones deben resolverse con el cliente antes de planificar la siguiente versión.

| ID | Cuestión | Por qué importa |
|---|---|---|
| C-01 | ¿La aplicación seguirá siendo una demostración comercial o se convertirá en un producto que use un taller real? | Determina si hay que abordar la sección 10. |
| C-04 | ¿El producto es para un solo taller o para varios? | Varios talleres exigen separar los datos por taller y hacer configurable la distribución del taller (RP-16). |
| C-05 | ¿Qué módulos son prioritarios para una primera versión en producción? | El alcance actual (14 módulos) es amplio; conviene empezar por el núcleo (OR, recepción, presupuestos, facturación). |
| C-06 | ¿Con qué aseguradoras, proveedores y programa de contabilidad trabaja el taller? | Define las integraciones RP-11 a RP-13. |

### Cuestiones resueltas

| ID | Cuestión | Resolución |
|---|---|---|
| C-02 | El requerimiento decía que «muchos clientes entrarán desde el teléfono». ¿Se refería a los propietarios de los vehículos o al personal del taller? | **Al personal del taller.** El requerimiento revisado dice: «El personal del taller, entrarán desde el teléfono». No hace falta un portal para los propietarios de los vehículos, así que se retira el requisito propuesto RP-19. Además, quita la frase «Muchos clientes entrarán desde el teléfono» y añade: «La aplicación la usa el personal del taller, a menudo desde el teléfono». |
| C-03 | El requerimiento mencionaba un «taller mecánico» y una «empresa fabricante de carrocerías». ¿Cuál es el tipo de taller? | **Un taller de reparación de chapa y pintura.** El requerimiento revisado ya no menciona el taller mecánico. La línea sobre la «empresa fabricante de carrocerías» explica el significado del nombre comercial; la línea siguiente confirma que se trata de un taller de chapa y pintura. |

---

## 12. Trazabilidad con el requerimiento original

| Requerimiento original (`requerimiento.txt`) | Dónde se cubre |
|---|---|
| «Aplicación web, software para administrar» un taller | Toda la aplicación; back-office (sección 4.3 a 4.16). |
| «Taller de enderezado y pintura de vehículos» | Proceso de 14 etapas (sección 3); presupuestos con chapa y pintura (4.9); módulo de pintura (4.7). |
| «Empresa fabricante de carrocerías…», «Carrosserie Centrale = Carrocería Central», «Es un taller de chapa y pintura» | Alcance (1.2); cuestión resuelta C-03. |
| «Lleva el control de los carros que entran, y en qué parte del proceso están» | Objetivo OBJ-1; mapa 3D (4.2); tablero de OR (4.5); recepción (4.4). |
| «El objetivo principal es saber en todo momento qué vehículos hay en el taller y en qué etapa están» | Objetivo OBJ-1; proceso de 14 etapas (sección 3); mapa 3D (4.2); tablero de OR (4.5). |
| «El personal del taller, entrarán desde el teléfono» | Usuarios del sistema (2.4); objetivo OBJ-6; RNF-01 a RNF-07; cuestión resuelta C-02. |
| «Revisar el diseño y ajustarlo para que se vea bien en un celular o tablet» | RNF-01 a RNF-07. |
| «Sin romper el diseño original. Debe seguir viéndose bien en una pantalla de computadora» | RNF-03. |
| «Piensa en móvil primero» | RNF-01. |
| «Revisa que el visor 3D funcione bien ahí» | RF-MAP-09, RF-MAP-10, RNF-07, RNF-13. |
| «La aplicación la usa el personal del taller, a menudo desde el teléfono» | Usuarios del sistema (2.4); objetivo OBJ-6; RNF-01; cuestión resuelta C-02. |

# Guion del video · Grupo 15 · Viaje a Cusco

Duración objetivo: **9:30** (máximo 10:00). Avanzar con → ; `F` pantalla completa.

| Integrante | Parte |
|---|---|
| **Julius** (Pérez Huamani, Julius Axl Nicolai) · TransAndino | Diapositivas 1–8 · Procesos (6 pts) |
| **Jefferson** (Mueras Villanueva, Jefferson Percy) · Aeropuerto del Cusco | Diapositivas 9–20 · Negocio (7), Técnico (3), Comparación (4) |

---

## Bloque 1 · Apertura y reto · 0:00 – 1:35 (Julius)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 0:00 | 1 Portada | "Buenos días, profesor. Somos el Grupo 15: Julius Pérez, de TransAndino, y Jefferson Mueras, del Aeropuerto del Cusco. Presentamos *Viaje a Cusco*, un sistema que une la venta de pasajes de bus Lima–Cusco con el estacionamiento del aeropuerto. Mostraremos cómo cambió el proceso, el sustento de negocio, la parte técnica con su costo y la comparación con otras plataformas." |
| 0:30 | 2 El reto | "El problema: dos empresas atienden al mismo viajero, pero no se hablan. TransAndino no sabe que su pasajero dejó el auto en el aeropuerto, y el aeropuerto no sabe cuándo vuelve el dueño. Por eso definimos objetivos del sistema de información según Laudon: excelencia operacional, intimidad con el cliente, mejores decisiones y ventaja competitiva." |
| 0:55 | 3 Historia del cliente | "Este es nuestro cliente: un cusqueño que deja su auto en el aeropuerto, vuela a Lima por trabajo o trámites y vuelve en bus, porque es más barato o porque trae carga. Al comprar su pasaje de regreso, reserva el estacionamiento justo hasta la hora en que llega su bus. Cuando llega, recoge su auto: la garita lee su QR y ya estaba pagado. Antes, ninguna empresa sabía que era el mismo cliente. Nuestra meta es que 12 de cada 100 pasajeros a Cusco compren los dos servicios." |

## Bloque 2 · Procesos · 1:35 – 4:05 (Julius) — criterio 3 (6 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 1:35 | 4 Proceso antes | "Así era antes: el cliente escribía por WhatsApp, el vendedor anotaba en un cuaderno y llamaba al aeropuerto para pasar los datos. Se escribía lo mismo dos o tres veces. Resultado: 12 minutos por operación, 6 de cada 100 reservas con error y ningún registro de quién cambió qué." |
| 2:05 | 5 Proceso después | "Ahora: uno, el cliente compra en la web: ruta, asiento y cupón. Dos, el servidor calcula el precio y cobra en línea. Tres, la llegada del bus se convierte en la hora de recojo del auto, ya llena. Cuatro, paga el estacionamiento en el mismo pago. Cinco, el aeropuerto ve qué dueños vuelven hoy y en qué bus. Seis, la garita lee el QR. Son 2 minutos, 1 % de error y el 100 % de los cambios queda registrado. No solo automatizamos: eliminamos la doble digitación." |
| 2:45 | 6 Cambios por rol | "Cambió el trabajo de cada persona. El cliente compra solo, a cualquier hora. El vendedor deja de copiar datos y atiende casos especiales. El administrador cambia precios y rutas desde un panel. El empleado del aeropuerto ya no recibe llamadas: ve las llegadas en pantalla. El cajero abre y cierra caja con arqueo automático. Y la gerencia decide con indicadores en vivo." |
| 3:15 | 7 Medición | "¿Cómo lo medimos? Tiempo: de 12 a 2 minutos, 83 % menos. Errores: de 6 % a 1 %. Horas de trabajo al mes: de 170 a 28. Y el sistema no permite los errores típicos: vender dos veces el mismo asiento, cobrar dos veces o saltarse un estado. Lo comprobamos con 115 pruebas automáticas en Postman." |
| 3:45 | 8 La app | "Este es el sistema real, publicado en internet: la compra, mis viajes con pasaje y estacionamiento juntos, el tablero del personal y el panel de administración. Ahora Jefferson explica el sustento de negocio." |

## Bloque 3 · Negocio · 4:05 – 6:10 (Jefferson) — criterio 2 (7 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 4:05 | 9 Indicadores | "Medimos cinco indicadores, cada uno con fórmula y meta: tiempo por operación de 12 a 2 minutos; reservas con error de 6 a 1 %; venta cruzada de 5 a 12 %; ticket promedio por viajero de S/ 71.35 a S/ 73.24; y horas de trabajo de 170 a 28 al mes." |
| 4:45 | 10 Beneficio mensual | "De dónde sale el ahorro: tiempo ahorrado S/ 1,133, errores evitados S/ 375 y venta cruzada S/ 794. Son S/ 2,302 al mes; menos S/ 427 de operación, quedan **S/ 1,875 netos al mes**." |
| 5:15 | 11 Recuperación | "Invertimos S/ 8,000. Se recupera en **4.3 meses**. Aunque solo lográramos la mitad, sería en 11 meses; en el escenario optimista, en 3.1. Y aquí vemos la ganancia acumulada: a los 3 años deja **S/ 59,505**." |
| 5:45 | 12 Supuestos y fuentes | "Cada número tiene una fuente. El costo por hora sale del sueldo mínimo más beneficios sociales; los precios de las plataformas son precios de lista; y lo que es estimado lo marcamos así, porque la página Indicadores del negocio lo reemplaza con datos reales de la base." |

## Bloque 4 · Técnico · 6:10 – 7:20 (Jefferson) — criterio 1 (3 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 6:10 | 13 Arquitectura | "React en Vercel, API Node con Express en Render, con 73 operaciones documentadas en Swagger, y PostgreSQL en Neon. Capas: rutas, middlewares, controladores, servicios y repositorios." |
| 6:35 | 14 Control de datos | "Seguridad: JWT, roles, contraseñas cifradas, transacciones con bloqueo para no vender dos veces el mismo asiento, bitácora de cambios y cumplimiento de la Ley 29733." |
| 7:00 | 15 Costo a 3 años | "El costo total a 3 años de nuestra solución es S/ 23,372, con hosting y mantenimiento incluidos." |

## Bloque 5 · Comparación, riesgos y cierre · 7:20 – 9:30 (Jefferson → ambos) — criterio 4 (4 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 7:20 | 16 Matriz | "Comparamos seis opciones en ocho criterios. Somos honestos: perdemos en rapidez de lanzamiento y necesitamos mantenimiento." |
| 7:40 | 17 Cuándo sí / no | "Si solo quieres una vitrina, Wix basta. Si solo vendes boletos y no tienes equipo, una boletería SaaS. Pero si integras dos empresas o pagarías comisión por cada venta, conviene a medida: es nuestro caso." |
| 8:00 | 18 Por qué el nuestro | "¿Por qué gana el nuestro? Un solo pago para pasaje y estacionamiento; cero comisión, cuando la boletería nos cobraría S/ 3,360 al mes; ningún asiento vendido dos veces; datos propios; crecer sin pagar licencias; y el software se adapta al proceso. En 3 años deja S/ 60 mil de ganancia neta, unos S/ 32 mil más que la segunda mejor opción, y Shopify y la boletería pierden dinero." |
| 8:40 | 19 Riesgos y próximos pasos | "¿Qué puede salir mal? Que el servidor se caiga, perder datos, una fuga de datos personales, que pocos clientes usen la web o depender de una sola persona; cada riesgo tiene su mitigación. Lo que sigue: pago real con Yape y tarjeta, aviso por WhatsApp cuando llega el bus, app móvil, más rutas y medir tres meses para ajustar las metas." |
| 9:15 | 20 Cierre | **Ambos:** "No lo supusimos: lo medimos. Gracias." |

---

## Checklist de entrega

- [ ] Grabar (pantalla + voz o cámara), máx. 10 min, subir a YouTube (no listado).
- [ ] En Drive: enlace de YouTube + enlace de la presentación (https://examenfinal-fz4l.onrender.com) o el PDF.
- [ ] Antes de grabar, abrir la API en Render (tarda ~1 min en despertar) si se muestra la app.
- [ ] Las cifras son estimaciones con supuestos declarados (diapositiva 12); se ajustan en el simulador de la app.

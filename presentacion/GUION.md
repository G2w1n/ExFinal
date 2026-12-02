# Guion del video · Grupo 15 · Viaje a Cusco

Duración objetivo: **9:40** (máximo 10:00). Avanzar diapositivas con → ; `P` reproduce solo; `F` pantalla completa.

| Integrante | Parte |
|---|---|
| **Julius** (Pérez Huamani, Julius Axl Nicolai) · TransAndino | Diapositivas 1–7 · Procesos (6 pts) |
| **Jefferson** (Mueras Villanueva, Jefferson Percy) · Aeropuerto del Cusco | Diapositivas 8–17 · Negocio (7), Técnico (3), Comparación (4) |

---

## Bloque 1 · Apertura y reto · 0:00 – 1:00 (Julius)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 0:00 | 1 Portada | "Somos el Grupo 15. Presentamos *Viaje a Cusco*: una sola plataforma que une el bus de TransAndino (Lima → Cusco) con los servicios del Aeropuerto del Cusco." |
| 0:20 | 2 Reto | "Antes eran dos islas: cada empresa vendía por su lado, sin datos compartidos. Nos planteamos seis objetivos de sistema de información: vender, reservar, enlazar, medir, controlar y decidir." |

## Bloque 2 · Procesos · 1:00 – 3:40 (Julius) — criterio 3 (6 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 1:00 | 3 Proceso antes | "Así se atendía antes: ventanilla, cuaderno y llamadas. Una venta tomaba **12 minutos**, **6 de cada 100** tenían error y no quedaba rastro de quién cambió qué." |
| 1:40 | 4 Proceso después | "Ahora el cliente compra solo: elige asiento, paga y recibe su boleto con QR. **2 minutos**, **1 %** de error y **100 %** de los cambios quedan registrados en la bitácora." |
| 2:20 | 5 Roles | "Cambia cada rol: el cliente se autoatiende, el vendedor pasa a supervisar, el administrador decide con tableros y el personal del aeropuerto valida con QR." |
| 2:50 | 6 Medición | "¿Cómo medimos? El tiempo, desde que se abre la compra hasta el pago. Los errores, contando los rechazos que el sistema bloquea: asiento doble (409) y datos inválidos (400). Los **115 tests de Postman** lo prueban." |
| 3:20 | 7 Capturas | "Esto es el sistema real funcionando: compra, mis viajes, tablero y panel." *(Opcional: cortar a grabación de pantalla de 15 s.)* |

## Bloque 3 · Negocio · 3:40 – 6:20 (Jefferson) — criterio 2 (7 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 3:40 | 8 Indicadores | "Medimos cinco indicadores, cada uno con su fórmula y meta: tiempo por venta 12 → 2 min; errores 6 % → 1 %; venta cruzada 5 % → 20 %; ticket promedio S/ 71.35 → 75.40; horas de personal 170 → 28 al mes." |
| 4:40 | 9 Beneficio | "Sumando ahorro de tiempo, errores evitados y venta cruzada, el beneficio bruto es **S/ 3,209 al mes**. Menos S/ 427 de operación: **S/ 2,782 netos al mes**." |
| 5:20 | 10 Recuperación | "Invertimos S/ 8,000. Lo recuperamos en **2.9 meses**. Aunque todo saliera a la mitad, se recupera en 6.8 meses; en el escenario optimista, 2.1." |
| 5:50 | *(demo)* | Mostrar en la app **CRM → Indicadores del negocio**: "Estos datos salen en vivo de la base. Si muevo este control, el plazo se recalcula." |

## Bloque 4 · Técnico · 6:20 – 7:50 (Jefferson) — criterio 1 (3 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 6:20 | 11 Arquitectura | "React en Vercel, API Node/Express en Render con 73 operaciones documentadas en Swagger y base PostgreSQL en Neon. Capas: rutas, middlewares, controladores, servicios y repositorios." |
| 6:50 | 12 Control de datos | "Seguridad: JWT, roles, contraseñas cifradas, transacciones con bloqueo para que no se venda dos veces el mismo asiento, bitácora de cambios y cumplimiento de la Ley 29733 de datos personales." |
| 7:20 | 13 Costo 3 años | "El costo total a 3 años de nuestra solución es **S/ 23,372**, y como genera beneficio, el resultado neto es **positivo en S/ 92 mil**." |

## Bloque 5 · Comparación y cierre · 7:50 – 9:40 (Jefferson → ambos) — criterio 4 (4 pts)

| Tiempo | Diapositiva | Qué decir |
|---|---|---|
| 7:50 | 14 Matriz | "Comparamos seis opciones: a medida, Shopify, WordPress, Wix, SaaS de boletería y Odoo, en ocho criterios. Somos honestos: perdemos en rapidez de lanzamiento y necesitamos mantenimiento." |
| 8:15 | 15 Cuándo sí / no | "Si solo quieres una vitrina, Wix basta. Si solo vendes boletos y no tienes equipo, un SaaS. Pero si integras dos empresas o pagarías comisión por cada venta, conviene a medida: ese es nuestro caso." |
| 8:40 | 16 Por qué el nuestro | "¿Por qué gana el nuestro? Uno: el viajero compra pasaje y estacionamiento en un solo pago; ningún enlatado lo hace, y eso sube la venta cruzada de 5 a 20 %. Dos: cero comisión; la boletería nos cobraría S/ 3,360 al mes. Tres: ningún asiento se vende dos veces. Cuatro: los datos son nuestros. Cinco: crecer no cuesta licencias. Seis: el software se adapta al proceso, no al revés. En 3 años deja **S/ 92 mil** de ganancia neta: 40 mil más que Odoo, y Shopify y la boletería incluso pierden dinero." |
| 9:20 | 17 Cierre | **Ambos:** "No lo supusimos: lo medimos. Gracias." |

---

## Checklist de entrega

- [ ] Grabar (pantalla + voz o cámara), máx. 10 min, subir a YouTube (no listado).
- [ ] Exportar o subir `Grupo15_ViajeACusco_Sustentacion.pdf`.
- [ ] Un integrante sube a Drive: enlace YouTube + PDF/Canva.
- [ ] Antes de grabar, abrir la API en Render (tarda ~1 min en despertar).
- [ ] Las cifras son estimaciones con supuestos declarados; se ajustan en el simulador.

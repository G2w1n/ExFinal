// src/negocio/casoNegocio.js
// Caso de negocio del proyecto: indicadores con fórmula (antes → meta), ahorro, recuperación de la inversión,
// costo total a 3 años (TCO) frente a plataformas enlatadas y sensibilidad. Funciones PURAS (se prueban con Vitest).
//
// Las cifras de SUPUESTOS son estimaciones del grupo (no datos auditados): se pueden cambiar en la app
// («Indicadores del negocio») y todo se recalcula. Los precios de las plataformas son de referencia y aproximados.

export const TIPO_CAMBIO = 3.75; // S/ por US$ (referencia)

export const SUPUESTOS = {
  pasajesMes: 600,            // pasajes vendidos al mes por TransAndino
  reservasMes: 250,           // reservas de estacionamiento al mes
  pasajePromedio: 70,         // S/ por pasaje
  reservaPromedio: 45,        // S/ por reserva de estacionamiento
  aCusco: 0.6,                // parte de los pasajeros que llegan a Cusco
  costoHora: 8,               // S/ por hora de un empleado (sueldo + cargas)
  minutosAntes: 12,           // minutos por operación con WhatsApp, llamadas y cuaderno
  minutosDespues: 2,          // minutos por operación con el sistema
  erroresAntes: 0.06,         // reservas con error (placa, hora o día mal anotados)
  erroresDespues: 0.01,
  costoError: 30,             // S/ por error (tiempo de corrección + compensación al cliente)
  ventaCruzadaAntes: 0.05,    // pasajeros a Cusco que también reservaban estacionamiento
  ventaCruzadaDespues: 0.12,  // meta realista: 12 de cada 100 pasajeros a Cusco
  margenEstacionamiento: 0.7, // parte de cada reserva que queda como ganancia
  horasDesarrollo: 320,       // 2 integrantes × 160 h
  costoHoraDesarrollo: 25,    // S/ por hora de desarrollo
  hostingMes: 172,            // Render + Neon + Vercel en planes pagados (~US$ 46)
  mantenimientoHorasMes: 10,
  dominioAnual: 60,
};

const r2 = (n) => Math.round(n * 100) / 100;
const r1 = (n) => Math.round(n * 10) / 10;

// Indicadores de negocio: cada uno con su fórmula, el valor antes y la meta con el sistema
export function indicadores(s = SUPUESTOS) {
  const operaciones = s.pasajesMes + s.reservasMes;
  const viajerosCusco = s.pasajesMes * s.aCusco;
  const horasAhorradas = (operaciones * (s.minutosAntes - s.minutosDespues)) / 60;
  const ticketAntes = s.pasajePromedio + s.ventaCruzadaAntes * s.aCusco * s.reservaPromedio;
  const ticketDespues = s.pasajePromedio + s.ventaCruzadaDespues * s.aCusco * s.reservaPromedio;
  return [
    { id: 'tiempo', nombre: 'Tiempo por operación', formula: 'minutos de trabajo ÷ operaciones', antes: s.minutosAntes, despues: s.minutosDespues, unidad: 'min', mejor: 'menos' },
    { id: 'errores', nombre: '% de reservas con error', formula: 'reservas con error ÷ reservas', antes: s.erroresAntes * 100, despues: s.erroresDespues * 100, unidad: '%', mejor: 'menos' },
    { id: 'cruzada', nombre: 'Venta cruzada', formula: 'reservas enlazadas ÷ pasajeros a Cusco', antes: s.ventaCruzadaAntes * 100, despues: s.ventaCruzadaDespues * 100, unidad: '%', mejor: 'mas' },
    { id: 'ticket', nombre: 'Ticket promedio por viajero', formula: 'ventas (pasaje + estacionamiento) ÷ viajeros', antes: r2(ticketAntes), despues: r2(ticketDespues), unidad: 'S/', mejor: 'mas' },
    { id: 'horas', nombre: 'Horas de trabajo al mes', formula: 'operaciones × minutos ÷ 60', antes: r1((operaciones * s.minutosAntes) / 60), despues: r1((operaciones * s.minutosDespues) / 60), unidad: 'h', mejor: 'menos' },
  ].map((i) => ({ ...i, viajerosCusco, horasAhorradas: r1(horasAhorradas) }));
}

// Beneficio mensual: ahorro de tiempo + errores evitados + margen de la venta cruzada nueva
export function beneficios(s = SUPUESTOS) {
  const operaciones = s.pasajesMes + s.reservasMes;
  const horasAhorradas = (operaciones * (s.minutosAntes - s.minutosDespues)) / 60;
  const tiempo = horasAhorradas * s.costoHora;
  const errores = s.reservasMes * (s.erroresAntes - s.erroresDespues) * s.costoError;
  const reservasNuevas = s.pasajesMes * s.aCusco * (s.ventaCruzadaDespues - s.ventaCruzadaAntes);
  const ventaCruzada = reservasNuevas * s.reservaPromedio * s.margenEstacionamiento;
  const operacion = s.hostingMes + s.mantenimientoHorasMes * s.costoHoraDesarrollo + s.dominioAnual / 12;
  const bruto = tiempo + errores + ventaCruzada;
  return {
    horasAhorradas: r1(horasAhorradas), tiempo: r2(tiempo), errores: r2(errores), reservasNuevas: r1(reservasNuevas),
    ventaCruzada: r2(ventaCruzada), bruto: r2(bruto), operacion: r2(operacion), neto: r2(bruto - operacion),
  };
}

export const inversion = (s = SUPUESTOS) => s.horasDesarrollo * s.costoHoraDesarrollo;

// Recuperación (meses) = inversión ÷ beneficio neto mensual
export function recuperacion(s = SUPUESTOS, factor = 1) {
  const b = beneficios(s);
  const neto = b.bruto * factor - b.operacion;
  return neto > 0 ? r1(inversion(s) / neto) : Infinity;
}

// Sensibilidad: ¿y si los beneficios son la mitad o un 30 % más?
export const sensibilidad = (s = SUPUESTOS) => [
  { escenario: 'Pesimista', factor: 0.5, meses: recuperacion(s, 0.5) },
  { escenario: 'Esperado', factor: 1, meses: recuperacion(s, 1) },
  { escenario: 'Optimista', factor: 1.3, meses: recuperacion(s, 1.3) },
];

// Plataformas comparadas. ventasMes = lo que el negocio cobra al mes (base de las comisiones).
// inicial: configuración/adaptación (S/) · mes: suscripción, apps y mantenimiento (S/) · comision: % sobre las ventas
// cubreIntegracion: parte del beneficio que logra (0 = no une pasaje y estacionamiento, 1 = lo logra completo)
export function plataformas(s = SUPUESTOS) {
  const usd = (n) => n * TIPO_CAMBIO;
  return [
    { id: 'medida', nombre: 'A medida (nuestro sistema)', inicial: inversion(s), mes: s.hostingMes + s.mantenimientoHorasMes * s.costoHoraDesarrollo + s.dominioAnual / 12, comision: 0, cubreIntegracion: 1 },
    { id: 'shopify', nombre: 'Shopify + app de reservas', inicial: 3000, mes: usd(39 + 30), comision: 0.02, cubreIntegracion: 0.3 },
    { id: 'woo', nombre: 'WordPress + WooCommerce', inicial: 3500, mes: 40 + usd(300) / 12 + 6 * s.costoHoraDesarrollo, comision: 0, cubreIntegracion: 0.5 },
    { id: 'wix', nombre: 'Wix (plan Business)', inicial: 1500, mes: usd(36) + 60, comision: 0, cubreIntegracion: 0.2 },
    { id: 'boleteria', nombre: 'SaaS de boletería de buses', inicial: 0, mes: 0, comision: 0.08, base: 'pasajes', cubreIntegracion: 0.15 },
    { id: 'odoo', nombre: 'ERP Odoo (6 usuarios)', inicial: 15000, mes: usd(31) * 6, comision: 0, cubreIntegracion: 0.8 },
  ].map((p) => {
    const ventas = p.base === 'pasajes' ? s.pasajesMes * s.pasajePromedio : s.pasajesMes * s.pasajePromedio + s.reservasMes * s.reservaPromedio;
    const mensual = p.mes + ventas * p.comision;
    return { ...p, mensual: r2(mensual), tco3: Math.round(p.inicial + 36 * mensual) };
  });
}

// Costo acumulado mes a mes (0 a 36) de cada plataforma, para el gráfico del TCO
export function costoAcumulado(s = SUPUESTOS) {
  const ps = plataformas(s);
  return Array.from({ length: 37 }, (_, mes) => Object.fromEntries([['mes', mes], ...ps.map((p) => [p.id, Math.round(p.inicial + mes * p.mensual)])]));
}

// Costo neto a 3 años = TCO − beneficios que cada opción realmente logra (según cuánto integra)
export function costoNeto3(s = SUPUESTOS) {
  const b = beneficios(s);
  return plataformas(s).map((p) => ({ ...p, beneficio3: Math.round(36 * b.bruto * p.cubreIntegracion), neto3: Math.round(p.tco3 - 36 * b.bruto * p.cubreIntegracion) }));
}

// Mes en que el sistema a medida empieza a costar menos que cada plataforma (punto de cruce)
export function cruce(s = SUPUESTOS) {
  const ps = plataformas(s);
  const medida = ps.find((p) => p.id === 'medida');
  return ps.filter((p) => p.id !== 'medida').map((p) => {
    const dif = p.mensual - medida.mensual;
    const mes = dif > 0 ? Math.ceil((medida.inicial - p.inicial) / dif) : null;
    return { id: p.id, nombre: p.nombre, mes: mes !== null && mes >= 0 ? mes : (medida.inicial <= p.inicial ? 0 : null) };
  });
}

// Comparación cualitativa (criterio 4): cuándo SÍ y cuándo NO conviene cada opción
export const CRITERIOS = ['Une pasaje y estacionamiento', 'Datos propios', 'Sin comisión por venta', 'Mapa de asientos y estados', 'Rápido de lanzar', 'Sin equipo técnico', 'Crece sin pagar por usuario', 'Reportes a medida'];
export const COMPARACION = {
  medida: { notas: [1, 1, 1, 1, 0, 0, 1, 1], si: 'Proceso propio (2 empresas integradas), comisiones que crecerían con las ventas, datos como ventaja.', no: 'Catálogo simple, poco presupuesto o sin nadie que lo mantenga.' },
  shopify: { notas: [0, 0, 0, 0.5, 1, 1, 0.5, 0.5], si: 'Tienda de productos con envío; urgencia por vender en días.', no: 'Asientos, horarios y dos empresas: necesita apps y paga comisión (sin Shopify Payments en Perú).' },
  woo: { notas: [0.5, 1, 1, 0.5, 0.5, 0, 1, 0.5], si: 'Ya tienen WordPress y alguien que maneje plugins; contenido + ventas simples.', no: 'Lógica propia (F1, F2, F3): depende de plugins de terceros que se rompen al actualizar.' },
  wix: { notas: [0, 0, 1, 0, 1, 1, 0.5, 0], si: 'Página informativa o reservas simples sin integración.', no: 'Reglas de negocio, estados en orden y datos compartidos entre empresas.' },
  boleteria: { notas: [0, 0, 0, 1, 1, 1, 0, 0.5], si: 'Operador pequeño sin equipo técnico que solo vende pasajes.', no: 'Comisión de ~8 % por pasaje para siempre y no cubre el estacionamiento.' },
  odoo: { notas: [0.5, 1, 1, 0.5, 0, 0, 0, 1], si: 'Empresa mediana que además necesita contabilidad, inventario y RR. HH.', no: 'Pyme que usaría pocos módulos: paga licencias por usuario y especialistas.' },
};

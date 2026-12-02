// src/services/pasajes.service.js
// Reglas de TransAndino: precio en el servidor, asiento libre, estados en orden y transacciones
import { enTransaccion, pool } from '../config/db.js';
import * as repo from '../repositories/pasajes.repository.js';
import * as historial from '../repositories/historial.repository.js';
import * as pagos from '../repositories/pagos.repository.js';
import { tieneRol } from '../middlewares/requireRol.js';
import { AppError } from '../utils/AppError.js';
import { cotizarPasaje, sumarHoras, tipoDeAsiento } from '../utils/tarifas.js';
import { FECHA, numero } from '../utils/validaciones.js';
import { buscarPorCorreo } from '../repositories/usuarios.repository.js';
import { avisarPasaje } from '../config/tiempoReal.js';
import * as cupones from './cupones.service.js';
import { usar as usarCupon } from '../repositories/cupones.repository.js';
import { registrarReembolso } from '../repositories/reembolsos.repository.js';

const METODOS = ['tarjeta', 'billetera', 'efectivo'];
// Estados en orden: de cada estado, a cuáles se puede pasar
const SIGUIENTES = { registrado: ['pagado', 'cancelado'], pagado: ['abordado', 'cancelado'], abordado: [], cancelado: [] };

const esPersonalTA = (u) => tieneRol(u, 'transandino', 'administrador', 'empleado');
const hoyEnLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

export const rutas = () => repo.rutas();
const DESCUENTO_IDA_VUELTA = 10;
const HORAS_PARA_REEMBOLSO = 24;
const preciosDe = (ruta) => ({ semicama: Number(ruta.precio_semicama), cama: Number(ruta.precio_cama) });
const descuentosDe = (cupon, idaVuelta) => [
  ...(cupon ? [{ etiqueta: `Cupón ${cupon.codigo}`, porcentaje: cupon.porcentaje }] : []),
  ...(idaVuelta ? [{ etiqueta: 'Ida y vuelta', porcentaje: DESCUENTO_IDA_VUELTA }] : []),
];

// Precio calculado aquí: con la ruta usa sus precios; con cupón o ida y vuelta, aplica el descuento
export async function cotizar(usuario, datos) {
  const ruta = datos.id_ruta ? await repo.ruta(numero(datos.id_ruta, 'La ruta', { min: 1, entero: true })) : null;
  if (datos.id_ruta && !ruta) throw new AppError(400, 'Esa ruta no existe.');
  const cupon = await cupones.validar(datos.cupon, usuario);
  const r = cotizarPasaje({ ...datos, precios: ruta ? preciosDe(ruta) : undefined, descuentos: descuentosDe(cupon, Boolean(datos.ida_vuelta)) });
  return { ...r, cupon };
}

// Valida y arma los datos del viaje: ruta, fecha, asiento libre y precio calculado aquí
async function armarViaje(body, excepto = 0, { cupon = null, idaVuelta = false } = {}) {
  const ruta = await repo.ruta(numero(body.id_ruta, 'La ruta', { min: 1, entero: true }));
  if (!ruta) throw new AppError(400, 'Esa ruta no existe.');
  const fecha = String(body.fecha ?? '');
  if (!FECHA.test(fecha)) throw new AppError(400, 'Elige la fecha del viaje.');
  if (fecha < hoyEnLima()) throw new AppError(400, 'La fecha del viaje ya pasó.');
  const asiento = numero(body.asiento, 'El asiento', { min: 1, max: 40, entero: true });
  const tipoAsiento = tipoDeAsiento(asiento); // 1–12 cama (1.er piso), 13–40 semicama (2.º piso)
  const equipajeKg = numero(body.equipaje_kg ?? 0, 'El equipaje', { min: 0, max: 100 });

  const fechaSalida = `${fecha} ${ruta.hora_salida}:00`;
  if ((await repo.asientosOcupados(ruta.id, fechaSalida, excepto)).includes(asiento)) {
    throw new AppError(409, `El asiento ${asiento} ya está vendido para ese viaje. Elige otro.`);
  }
  return {
    idRuta: ruta.id, fechaSalida, horaLlegada: sumarHoras(fechaSalida, ruta.duracion_horas),
    asiento, tipoAsiento, equipajeKg, ruta,
    ...(({ total, descuento }) => ({ precio: total, descuento }))(cotizarPasaje({ tipo_asiento: tipoAsiento, equipaje_kg: equipajeKg,
      precios: preciosDe(ruta), descuentos: descuentosDe(cupon, idaVuelta) })),
    cupon: cupon?.codigo ?? null,
  };
}

export async function disponibilidad({ id_ruta, desde, dias = 90 }) {
  const ruta = await repo.ruta(numero(id_ruta, 'La ruta', { min: 1, entero: true }));
  if (!ruta) throw new AppError(400, 'Esa ruta no existe.');
  const inicio = FECHA.test(String(desde ?? '')) ? desde : hoyEnLima();
  return { total: 40, dias: await repo.vendidosPorDia(ruta.id, inicio, numero(dias, 'Los días', { min: 1, max: 180, entero: true })) };
}

export async function asientos({ id_ruta, fecha }) {
  const ruta = await repo.ruta(numero(id_ruta, 'La ruta', { min: 1, entero: true }));
  if (!ruta || !FECHA.test(String(fecha ?? ''))) throw new AppError(400, 'Elige la ruta y la fecha.');
  return { ocupados: await repo.asientosOcupados(ruta.id, `${fecha} ${ruta.hora_salida}:00`), total: 40 };
}

// Para quién es la compra: el cliente compra para sí; el personal de TransAndino puede vender a un cliente
async function compradorDe(usuario, body) {
  if (body.correo_cliente) {
    if (!esPersonalTA(usuario)) throw new AppError(403, 'Solo el personal de TransAndino vende a otros clientes.');
    const cliente = await buscarPorCorreo(String(body.correo_cliente).trim().toLowerCase());
    if (!cliente) throw new AppError(404, 'No hay un cliente con ese correo.');
    return cliente.id;
  }
  if (!tieneRol(usuario, 'transandino', 'cliente', 'administrador', 'empleado')) throw new AppError(403, 'Tu cuenta no tiene acceso a TransAndino.');
  return usuario.id;
}

// Guarda el pasaje (y suma el uso del cupón) dentro de la transacción
async function guardar(db, usuario, viaje, idUsuario, nota) {
  if (viaje.cupon && !(await usarCupon(db, viaje.cupon))) throw new AppError(409, `El cupón ${viaje.cupon} ya se agotó.`);
  const nuevo = await repo.crear(db, { ...viaje, idUsuario });
  await historial.registrar(db, { entidad: 'pasaje', id: nuevo, estado: 'registrado', usuarioId: usuario.id, nota });
  return nuevo;
}

export async function comprar(usuario, body) {
  const idUsuario = await compradorDe(usuario, body);
  const cupon = await cupones.validar(body.cupon, { id: idUsuario });
  const viaje = await armarViaje(body, 0, { cupon });
  const id = await enTransaccion((db) => guardar(db, usuario, viaje, idUsuario,
    `${body.correo_cliente ? 'Venta presencial' : 'Compra en línea'}${viaje.cupon ? ` · cupón ${viaje.cupon}` : ''}`));
  const p = await repo.porId(id);
  avisarPasaje(p, 'comprado');
  return p;
}

// Ida y vuelta: los dos pasajes en una sola transacción, cada uno con 10 % de descuento (y el cupón, si hay).
// La vuelta usa la ruta inversa; su asiento es el elegido o, si no se eligió, el mismo de la ida o el primero libre.
export async function idaYVuelta(usuario, body) {
  const idUsuario = await compradorDe(usuario, body);
  const cupon = await cupones.validar(body.cupon, { id: idUsuario });
  const ida = await armarViaje(body, 0, { cupon, idaVuelta: true });
  const rutaVuelta = await repo.rutaInversa(ida.ruta);
  if (!rutaVuelta) throw new AppError(409, `No hay ruta de regreso ${ida.ruta.destino} → ${ida.ruta.origen}.`);
  const fechaVuelta = String(body.fecha_vuelta ?? '');
  if (!FECHA.test(fechaVuelta)) throw new AppError(400, 'Elige la fecha del regreso.');
  if (fechaVuelta < ida.horaLlegada.slice(0, 10)) throw new AppError(400, 'El regreso debe ser el día que llegas o después.');
  const ocupados = await repo.asientosOcupados(rutaVuelta.id, `${fechaVuelta} ${rutaVuelta.hora_salida}:00`);
  const libre = (n) => !ocupados.includes(n);
  const asientoVuelta = body.asiento_vuelta ? Number(body.asiento_vuelta)
    : (libre(ida.asiento) ? ida.asiento : Array.from({ length: 40 }, (_, i) => i + 1).find(libre));
  if (!asientoVuelta) throw new AppError(409, 'El bus de regreso de ese día ya está lleno.');
  const vuelta = await armarViaje({ id_ruta: rutaVuelta.id, fecha: fechaVuelta, asiento: asientoVuelta, equipaje_kg: body.equipaje_kg ?? 0 }, 0,
    { cupon, idaVuelta: true });
  const [idIda, idVuelta] = await enTransaccion(async (db) => {
    const a = await guardar(db, usuario, ida, idUsuario, 'Compra ida y vuelta · ida');
    // El cupón se usa una sola vez (su descuento se aplica a los dos tramos)
    const b = await guardar(db, usuario, { ...vuelta, cupon: null, idIda: a }, idUsuario, 'Compra ida y vuelta · vuelta');
    if (cupon) await db.query(`UPDATE compras_pasajes SET cupon = $2 WHERE id = $1`, [b, cupon.codigo]);
    return [a, b];
  });
  const [pIda, pVuelta] = [await repo.porId(idIda), await repo.porId(idVuelta)];
  avisarPasaje(pIda, 'comprado');
  avisarPasaje(pVuelta, 'comprado');
  return { ida: pIda, vuelta: pVuelta, total: Number(pIda.precio) + Number(pVuelta.precio) };
}

// El dueño o el personal de TransAndino
async function obtenerPermitido(usuario, id) {
  const p = await repo.porId(id);
  if (!p) throw new AppError(404, 'Ese pasaje no existe.');
  if (p.id_usuario !== usuario.id && !esPersonalTA(usuario)) throw new AppError(403, 'Ese pasaje no es tuyo.');
  return p;
}

export const detalle = (usuario, id) => obtenerPermitido(usuario, id);

// Comprobante: solo de un pasaje pagado
export async function comprobante(usuario, id) {
  const pasaje = await obtenerPermitido(usuario, id);
  const pago = await pagos.deEntidad('pasaje', id);
  if (!pago) throw new AppError(409, 'Este pasaje todavía no está pagado.');
  return { pasaje, pago };
}
export const misPasajes = (usuario) => repo.deUsuario(usuario.id);
export const listar = (filtros) => repo.listar({ buscar: String(filtros.buscar ?? ''), estado: String(filtros.estado ?? ''), fecha: String(filtros.fecha ?? '') });

export async function historialDe(usuario, id) {
  await obtenerPermitido(usuario, id);
  return historial.deEntidad('pasaje', id);
}

// Solo se edita antes de pagar: cambian ruta, fecha, asiento y equipaje, y el precio se recalcula
export async function editar(usuario, id, body) {
  const p = await obtenerPermitido(usuario, id);
  if (p.estado !== 'registrado') throw new AppError(409, 'Solo se puede editar un pasaje que aún no se pagó.');
  // Se mantienen el cupón y el descuento de ida y vuelta con los que se compró
  const cupon = p.cupon ? await import('../repositories/cupones.repository.js').then((m) => m.porCodigo(p.cupon)) : null;
  const viaje = await armarViaje({
    id_ruta: body.id_ruta ?? p.id_ruta, fecha: body.fecha ?? p.fecha_salida.slice(0, 10),
    asiento: body.asiento ?? p.asiento, equipaje_kg: body.equipaje_kg ?? p.equipaje_kg,
  }, p.id, { cupon, idaVuelta: Boolean(p.id_ida) || await esIdaDeVuelta(p.id) });
  await enTransaccion(async (db) => {
    await repo.actualizar(db, id, viaje);
    await historial.registrar(db, { entidad: 'pasaje', id, estado: 'registrado', usuarioId: usuario.id, nota: 'Pasaje editado' });
  });
  const actualizado = await repo.porId(id);
  avisarPasaje(actualizado);
  return actualizado;
}

async function pasarA(usuario, id, nuevo, nota, alPasar) {
  const extra = await enTransaccion(async (db) => {
    const p = await repo.porId(id, db, true); // FOR UPDATE: nadie más lo cambia mientras tanto
    if (!p) throw new AppError(404, 'Ese pasaje no existe.');
    if (!SIGUIENTES[p.estado].includes(nuevo)) throw new AppError(409, `Un pasaje ${p.estado} no puede pasar a ${nuevo}.`);
    const extra = alPasar ? await alPasar(db, p) : null;
    await repo.cambiarEstado(db, id, nuevo);
    await historial.registrar(db, { entidad: 'pasaje', id, estado: nuevo, usuarioId: usuario.id, nota });
    return extra;
  });
  avisarPasaje(await repo.porId(id));
  return extra;
}

export async function pagar(usuario, id, { metodo }) {
  const p = await obtenerPermitido(usuario, id);
  if (!METODOS.includes(metodo)) throw new AppError(400, 'Elige el medio de pago.');
  const pago = await pasarA(usuario, id, 'pagado', `Pago con ${metodo}`, (db, fila) =>
    pagos.registrar(db, { entidad: 'pasaje', idEntidad: id, idUsuario: p.id_usuario, metodo, monto: fila.precio }));
  return { pasaje: await repo.porId(id), pago };
}

async function esIdaDeVuelta(id) {
  const { rows } = await pool.query(`SELECT 1 FROM compras_pasajes WHERE id_ida = $1`, [id]);
  return rows.length > 0;
}

const horasHasta = (fechaTexto) => (Date.parse(`${fechaTexto.replace(' ', 'T')}-05:00`) - Date.now()) / 36e5;

// Cancelar: sin pagar, siempre. Pagado: el cliente hasta 24 h antes de la salida (se le devuelve todo);
// el personal, en cualquier momento (también con reembolso).
export async function cancelar(usuario, id) {
  const p = await obtenerPermitido(usuario, id);
  const personal = esPersonalTA(usuario);
  let reembolso = null;
  if (p.estado === 'pagado') {
    if (!personal && horasHasta(p.fecha_salida) < HORAS_PARA_REEMBOLSO) {
      throw new AppError(409, `Faltan menos de ${HORAS_PARA_REEMBOLSO} horas para la salida: acércate a una agencia de TransAndino.`);
    }
    reembolso = Number(p.precio);
  }
  await pasarA(usuario, id, 'cancelado', reembolso !== null ? `Pasaje cancelado · reembolso S/ ${reembolso.toFixed(2)}` : 'Pasaje cancelado',
    reembolso !== null ? (db) => registrarReembolso(db, { entidad: 'pasaje', id, idUsuario: p.id_usuario, monto: reembolso,
      motivo: personal ? 'Cancelado por el personal' : `Cancelado por el cliente con más de ${HORAS_PARA_REEMBOLSO} h de anticipación` }) : undefined);
  return { ...(await repo.porId(id)), reembolso };
}

// Personal: marcar abordado o cancelar
export async function cambiarEstado(usuario, id, { estado }) {
  if (!['abordado', 'cancelado'].includes(estado)) throw new AppError(400, 'Estado no válido.');
  if (estado === 'cancelado') return cancelar(usuario, id);
  await pasarA(usuario, id, estado, 'Pasajero abordó el bus');
  return repo.porId(id);
}

export async function eliminar(usuario, id) {
  const p = await repo.porId(id);
  if (!p) throw new AppError(404, 'Ese pasaje no existe.');
  if (p.reserva_codigo) throw new AppError(409, `Tiene la reserva ${p.reserva_codigo} enlazada: cancélala primero.`);
  if (!['registrado', 'cancelado'].includes(p.estado)) throw new AppError(409, 'Solo se eliminan pasajes sin pagar o cancelados.');
  const { rows } = await pool.query(`SELECT 1 FROM reservas_estacionamiento WHERE id_pasaje = $1`, [id]);
  if (rows.length) throw new AppError(409, 'El pasaje tiene una reserva de estacionamiento enlazada.');
  await enTransaccion((db) => repo.eliminar(db, id));
  avisarPasaje(p, 'eliminado');
}

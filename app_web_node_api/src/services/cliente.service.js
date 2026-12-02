// src/services/cliente.service.js
// La cuenta del cliente: pasajero frecuente (puntos y canje), gastos, cupones y reseñas
import crypto from 'node:crypto';
import { enTransaccion } from '../config/db.js';
import * as repo from '../repositories/cliente.repository.js';
import * as cuponesRepo from '../repositories/cupones.repository.js';
import * as pasajes from '../repositories/pasajes.repository.js';
import { misCupones } from './cupones.service.js';
import { AppError } from '../utils/AppError.js';
import { numero } from '../utils/validaciones.js';

// 1 punto por cada S/ 10 pagados (menos lo devuelto). Niveles por puntos ganados.
export const SOLES_POR_PUNTO = 10;
export const CANJE = { puntos: 30, porcentaje: 10, dias: 90 };
export const NIVELES = [
  { nombre: 'Explorador', desde: 0 },
  { nombre: 'Viajero', desde: 30 },
  { nombre: 'Cóndor andino', desde: 80 },
];

export function nivelDe(ganados) {
  const i = NIVELES.findLastIndex((n) => ganados >= n.desde);
  const siguiente = NIVELES.at(i + 1) ?? null;
  return { nombre: NIVELES.at(i).nombre, siguiente: siguiente?.nombre ?? null, faltan: siguiente ? siguiente.desde - ganados : 0,
    progreso: siguiente ? (ganados - NIVELES.at(i).desde) / (siguiente.desde - NIVELES.at(i).desde) : 1 };
}

export async function puntos(usuario) {
  const t = await repo.totales(usuario.id);
  const ganados = Math.floor(Math.max(0, Number(t.pagado) - Number(t.devuelto)) / SOLES_POR_PUNTO);
  return { ganados, canjeados: t.canjeados, disponibles: ganados - t.canjeados, viajes: t.viajes, nivel: nivelDe(ganados),
    canje: CANJE, solesPorPunto: SOLES_POR_PUNTO, historial: await repo.canjes(usuario.id) };
}

// Canjear 30 puntos por un cupón personal de 10 % (vale 90 días)
export async function canjear(usuario) {
  const p = await puntos(usuario);
  if (p.disponibles < CANJE.puntos) throw new AppError(409, `Necesitas ${CANJE.puntos} puntos; tienes ${p.disponibles}.`);
  const codigo = `PUNTOS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const vence = new Date(Date.now() + CANJE.dias * 864e5).toISOString().slice(0, 10);
  await enTransaccion(async (db) => {
    await cuponesRepo.crear(db, { codigo, descripcion: `${CANJE.porcentaje} % por tus puntos de pasajero frecuente`, porcentaje: CANJE.porcentaje,
      vigenteHasta: vence, usosMax: 1, idUsuario: usuario.id });
    await repo.registrarCanje(db, { idUsuario: usuario.id, puntos: CANJE.puntos, cupon: codigo });
  });
  return { codigo, porcentaje: CANJE.porcentaje, vigente_hasta: vence, puntos: await puntos(usuario) };
}

export async function gastos(usuario) {
  const [meses, pagos] = await Promise.all([repo.gastosPorMes(usuario.id), repo.pagosDe(usuario.id)]);
  const total = pagos.reduce((s, p) => s + Number(p.monto), 0);
  const devuelto = pagos.reduce((s, p) => s + Number(p.reembolso ?? 0), 0);
  return { meses, pagos, total, devuelto, neto: total - devuelto };
}

export const cupones = (usuario) => misCupones(usuario);

// Reseña: solo de un pasaje propio ya abordado, una vez
export async function resenar(usuario, body) {
  const id = numero(body.id_pasaje, 'El pasaje', { min: 1, entero: true });
  const p = await pasajes.porId(id);
  if (!p || p.id_usuario !== usuario.id) throw new AppError(404, 'Ese pasaje no es tuyo.');
  if (p.estado !== 'abordado') throw new AppError(409, 'Puedes calificar tu viaje cuando ya lo hayas hecho.');
  const estrellas = numero(body.estrellas, 'Las estrellas', { min: 1, max: 5, entero: true });
  const comentario = String(body.comentario ?? '').trim().slice(0, 500) || null;
  try {
    return await repo.crearResena({ idPasaje: id, idUsuario: usuario.id, estrellas, comentario });
  } catch (err) {
    if (err.code === '23505') throw new AppError(409, 'Ya calificaste este viaje. ¡Gracias!');
    throw err;
  }
}

// Portada: las reseñas buenas, con el nombre abreviado ("Lucía Q.")
export async function resenasDestacadas() {
  const filas = await repo.resenas({ estrellas: 4, limite: 8 });
  return filas.filter((r) => r.comentario).map((r) => {
    const [nombre, apellido = ''] = r.cliente.split(' ');
    return { estrellas: r.estrellas, comentario: r.comentario, cliente: `${nombre} ${apellido.slice(0, 1)}.`.trim(), ruta: `${r.origen} → ${r.destino}`, creado: r.creado };
  });
}

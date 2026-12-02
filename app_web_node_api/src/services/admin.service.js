// src/services/admin.service.js
// Administración: cada administrador maneja SU app (rutas y precios: TransAndino; personal: el de su app).
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { enTransaccion } from '../config/db.js';
import * as repo from '../repositories/admin.repository.js';
import * as crm from '../repositories/crm.repository.js';
import * as cuponesRepo from '../repositories/cupones.repository.js';
import { resenas as listarResenas, resumenResenas } from '../repositories/cliente.repository.js';
import { buscarPorCorreo } from '../repositories/usuarios.repository.js';
import { tieneRol } from '../middlewares/requireRol.js';
import { AppError } from '../utils/AppError.js';
import { CORREO, FECHA, numero, texto } from '../utils/validaciones.js';

const MODULOS = ['transandino', 'aeropuerto'];
const hoyEnLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
const masDias = (fecha, n) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const personalDe = (u) => ({ pasajes: tieneRol(u, 'transandino', 'administrador', 'empleado'), reservas: tieneRol(u, 'aeropuerto', 'administrador', 'empleado') });
export const modulosAdmin = (u) => MODULOS.filter((m) => tieneRol(u, m, 'administrador'));

export async function resumen(usuario) {
  const p = personalDe(usuario);
  const [datos, salidas] = await Promise.all([repo.resumen({ ...p, cajeroId: usuario.id }), p.pasajes ? repo.proximasSalidas() : []]);
  return { ...datos, proximas_salidas: salidas, atiende: p };
}

// ----- Rutas y precios (administrador de TransAndino) -----
export const rutas = () => repo.rutas();
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
function datosRuta(body, actual = {}) {
  const salida = String(body.hora_salida ?? actual.hora_salida ?? '');
  if (!HORA.test(salida)) throw new AppError(400, 'La hora de salida debe tener el formato HH:MM.');
  const semicama = numero(body.precio_semicama ?? actual.precio_semicama, 'El precio semicama', { min: 1, max: 1000 });
  const cama = numero(body.precio_cama ?? actual.precio_cama, 'El precio cama', { min: 1, max: 1000 });
  if (cama < semicama) throw new AppError(400, 'El asiento cama no puede costar menos que el semicama.');
  return { salida, semicama, cama, duracion: numero(body.duracion_horas ?? actual.duracion_horas, 'La duración', { min: 0.5, max: 48 }),
    activo: body.activo === undefined ? actual.activo ?? true : Boolean(body.activo) };
}
export async function crearRuta(body) {
  const origen = texto(body.origen, 'El origen', { min: 2, max: 40 });
  const destino = texto(body.destino, 'El destino', { min: 2, max: 40 });
  if (origen.toLowerCase() === destino.toLowerCase()) throw new AppError(400, 'El origen y el destino deben ser distintos.');
  try {
    const id = await repo.crearRuta({ origen, destino, ...datosRuta(body) });
    return (await repo.rutas()).find((r) => r.id === id);
  } catch (err) {
    if (err.code === '23505') throw new AppError(409, `Ya existe la ruta ${origen} → ${destino}.`);
    throw err;
  }
}
export async function actualizarRuta(id, body) {
  const actual = (await repo.rutas()).find((r) => r.id === id);
  if (!actual) throw new AppError(404, 'Esa ruta no existe.');
  await repo.actualizarRuta(id, datosRuta(body, actual));
  return (await repo.rutas()).find((r) => r.id === id);
}

// ----- Personal (cada administrador, el de su app) -----
export const personal = (usuario) => repo.personal(modulosAdmin(usuario));

export async function crearEmpleado(usuario, body) {
  const modulo = String(body.modulo ?? '');
  if (!modulosAdmin(usuario).includes(modulo)) throw new AppError(403, 'Solo puedes crear personal de tu propia app.');
  const rol = body.rol === 'administrador' ? 'administrador' : 'empleado';
  const nombre = texto(body.nombre, 'El nombre', { min: 2, max: 80 });
  const correo = String(body.correo ?? '').trim().toLowerCase();
  if (!CORREO.test(correo)) throw new AppError(400, 'El correo no es válido.');
  if (await buscarPorCorreo(correo)) throw new AppError(409, 'Ya existe una cuenta con ese correo.');
  // Contraseña temporal: se muestra una sola vez para entregársela a la persona
  const clave = `T-${crypto.randomBytes(4).toString('hex')}`;
  const id = await enTransaccion(async (db) => repo.crearEmpleado(db, { nombre, correo, passwordHash: await bcrypt.hash(clave, 10), modulo, rol }));
  return { id, nombre, correo, modulo, rol, clave_temporal: clave };
}

export async function actualizarPersona(usuario, id, body) {
  if (id === usuario.id) throw new AppError(409, 'No puedes cambiar tu propio rol ni desactivarte.');
  const lista = await repo.personal(modulosAdmin(usuario));
  const persona = lista.find((p) => p.id === id);
  if (!persona) throw new AppError(404, 'Esa persona no es del personal de tu app.');
  if (body.rol !== undefined) {
    const modulo = String(body.modulo ?? '');
    if (!modulosAdmin(usuario).includes(modulo)) throw new AppError(403, 'Solo puedes cambiar roles de tu propia app.');
    if (!['cliente', 'empleado', 'administrador'].includes(body.rol)) throw new AppError(400, 'Rol no válido.');
    await repo.cambiarRol(id, modulo, body.rol);
  }
  if (body.activo !== undefined) await repo.cambiarActivo(id, Boolean(body.activo));
  return (await repo.personal(MODULOS)).find((p) => p.id === id) ?? { id, eliminado_del_personal: true };
}

// ----- Ocupación, reportes y bitácora -----
export async function ocupacion({ desde, dias = 14 }) {
  const inicio = FECHA.test(String(desde ?? '')) ? desde : hoyEnLima();
  return { total: 40, filas: await repo.ocupacion(inicio, numero(dias, 'Los días', { min: 1, max: 31, entero: true })) };
}

export async function ventas(usuario, { desde, hasta }) {
  const fin = FECHA.test(String(hasta ?? '')) ? hasta : hoyEnLima();
  const inicio = FECHA.test(String(desde ?? '')) ? desde : masDias(fin, -29);
  if (inicio > fin) throw new AppError(400, 'La fecha de inicio debe ser anterior a la final.');
  return { desde: inicio, hasta: fin, ...(await repo.ventas({ desde: inicio, hasta: fin, ...personalDe(usuario) })) };
}

export const bitacora = (usuario, q) => repo.bitacora({ entidad: ['pasaje', 'reserva'].includes(q.entidad) ? q.entidad : '',
  buscar: String(q.buscar ?? '').trim(), ...personalDe(usuario) });

// ----- CRM: reseñas y campañas -----
export async function resenas() {
  const [lista, resumen] = await Promise.all([listarResenas(), resumenResenas()]);
  return { resumen, resenas: lista };
}

export const campanas = () => repo.campanas();

// Indicadores medidos en la base: ticket promedio, venta cruzada, satisfacción, ocupación, cancelaciones
export async function negocio() {
  const d = await repo.negocio();
  const div = (a, b) => (Number(b) ? Number(a) / Number(b) : 0);
  return {
    ...d,
    ticket_promedio: Math.round(div(d.ventas, d.operaciones) * 100) / 100,
    venta_cruzada: Math.round(div(d.enlazados, d.pasajes_cusco) * 1000) / 10,
    tasa_cancelacion: Math.round(div(d.cancelados, d.registros) * 1000) / 10,
    ocupacion: Math.round(Number(d.ocupacion) * 1000) / 10,
    medido_en: new Date().toISOString(),
  };
}

const SEGMENTOS = ['todos', 'frecuente', 'regular', 'nuevo', 'inactivo'];
export async function crearCampana(usuario, body) {
  const nombre = texto(body.nombre, 'El nombre', { min: 3, max: 80 });
  const segmento = SEGMENTOS.includes(body.segmento) ? body.segmento : null;
  if (!segmento) throw new AppError(400, 'Elige a qué clientes va la campaña.');
  const mensaje = texto(body.mensaje, 'El mensaje', { min: 5, max: 300 });
  const porcentaje = numero(body.porcentaje, 'El descuento', { min: 1, max: 50, entero: true });
  const dias = numero(body.dias ?? 30, 'Los días de vigencia', { min: 1, max: 365, entero: true });
  const clientes = (await crm.clientes({ segmento: segmento === 'todos' ? '' : segmento })).map((c) => c.id);
  if (!clientes.length) throw new AppError(409, 'No hay clientes de ese tipo por ahora.');
  const cupon = `${nombre.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 8) || 'PROMO'}${porcentaje}`;
  const codigo = (await cuponesRepo.porCodigo(cupon)) ? `${cupon.slice(0, 12)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}` : cupon;
  const id = await enTransaccion(async (db) => {
    await cuponesRepo.crear(db, { codigo, descripcion: `${porcentaje} % · ${nombre}`, porcentaje, vigenteHasta: masDias(hoyEnLima(), dias) });
    return repo.crearCampana(db, { nombre, segmento, mensaje: `${mensaje} Usa el cupón ${codigo}.`, cupon: codigo, idAutor: usuario.id, clientes });
  });
  return (await repo.campanas()).find((c) => c.id === id);
}

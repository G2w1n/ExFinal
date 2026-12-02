// src/services/cupones.service.js
// Cupones de descuento: se validan y se aplican en el servidor (el navegador solo envía el código)
import * as repo from '../repositories/cupones.repository.js';
import { AppError } from '../utils/AppError.js';

const hoyEnLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
export const normalizarCodigo = (c) => String(c ?? '').trim().toUpperCase();

// Devuelve el cupón si se puede usar; si no, un 400 con el motivo
export async function validar(codigoTexto, usuario, db) {
  const codigo = normalizarCodigo(codigoTexto);
  if (!codigo) return null;
  const c = await repo.porCodigo(codigo, db);
  if (!c || !c.activo) throw new AppError(400, `El cupón ${codigo} no existe.`);
  if (c.vigente_hasta < hoyEnLima()) throw new AppError(400, `El cupón ${codigo} venció el ${c.vigente_hasta.split('-').reverse().join('/')}.`);
  if (c.usos_max !== null && c.usos >= c.usos_max) throw new AppError(400, `El cupón ${codigo} ya se agotó.`);
  if (c.id_usuario && c.id_usuario !== usuario?.id) throw new AppError(400, `El cupón ${codigo} es personal de otra cuenta.`);
  return { codigo: c.codigo, porcentaje: c.porcentaje, descripcion: c.descripcion };
}

export async function consultar(usuario, codigo) {
  const c = await validar(codigo, usuario);
  if (!c) throw new AppError(400, 'Escribe el código del cupón.');
  return c;
}

export const misCupones = (usuario) => repo.deUsuario(usuario.id);

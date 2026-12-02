// src/repositories/cupones.repository.js
import { pool } from '../config/db.js';

export async function porCodigo(codigo, db = pool) {
  const { rows } = await db.query(`SELECT *, to_char(vigente_hasta, 'YYYY-MM-DD') AS vigente_hasta FROM cupones WHERE codigo = $1`, [codigo]);
  return rows[0] ?? null;
}

// Suma un uso solo si todavía queda alguno (dentro de la transacción de la compra)
export async function usar(db, codigo) {
  const { rowCount } = await db.query(
    `UPDATE cupones SET usos = usos + 1 WHERE codigo = $1 AND activo AND (usos_max IS NULL OR usos < usos_max)`, [codigo]);
  return rowCount > 0;
}

export async function crear(db, { codigo, descripcion, porcentaje, vigenteHasta, usosMax = null, idUsuario = null }) {
  await db.query(
    `INSERT INTO cupones (codigo, descripcion, porcentaje, vigente_hasta, usos_max, id_usuario) VALUES ($1, $2, $3, $4, $5, $6)`,
    [codigo, descripcion, porcentaje, vigenteHasta, usosMax, idUsuario]);
}

// Cupones que el cliente puede usar: los suyos (canje de puntos) y los de las campañas que recibió
export async function deUsuario(idUsuario) {
  const { rows } = await pool.query(`
    SELECT c.codigo, c.descripcion, c.porcentaje, to_char(c.vigente_hasta, 'YYYY-MM-DD') AS vigente_hasta,
           (c.usos_max IS NOT NULL AND c.usos >= c.usos_max) AS agotado, c.id_usuario IS NOT NULL AS personal
      FROM cupones c
     WHERE c.activo AND c.vigente_hasta >= (NOW() AT TIME ZONE 'America/Lima')::date
       AND (c.id_usuario = $1 OR c.codigo IN (SELECT ca.cupon FROM campanas ca JOIN campana_clientes cc ON cc.id_campana = ca.id WHERE cc.id_usuario = $1))
     ORDER BY c.vigente_hasta`, [idUsuario]);
  return rows;
}

// src/repositories/reembolsos.repository.js
export async function registrarReembolso(db, { entidad, id, idUsuario, monto, motivo }) {
  const { rows } = await db.query(
    `INSERT INTO reembolsos (entidad, id_entidad, id_usuario, monto, motivo) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (entidad, id_entidad) DO NOTHING RETURNING monto, fecha`, [entidad, id, idUsuario, monto, motivo]);
  return rows[0] ?? null;
}

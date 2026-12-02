// src/repositories/cliente.repository.js
// Lo que el cliente ve de su cuenta: puntos, gastos, reseñas
import { pool } from '../config/db.js';

// Lo pagado menos lo devuelto (base de los puntos de pasajero frecuente)
export async function totales(idUsuario) {
  const { rows } = await pool.query(`
    SELECT (SELECT COALESCE(SUM(monto), 0) FROM pagos WHERE id_usuario = $1) AS pagado,
           (SELECT COALESCE(SUM(monto), 0) FROM reembolsos WHERE id_usuario = $1) AS devuelto,
           (SELECT COALESCE(SUM(puntos), 0)::int FROM canjes WHERE id_usuario = $1) AS canjeados,
           (SELECT COUNT(*)::int FROM compras_pasajes WHERE id_usuario = $1 AND estado IN ('pagado', 'abordado')) AS viajes`, [idUsuario]);
  return rows[0];
}

export async function canjes(idUsuario) {
  const { rows } = await pool.query(`SELECT puntos, cupon, fecha FROM canjes WHERE id_usuario = $1 ORDER BY fecha DESC`, [idUsuario]);
  return rows;
}

export async function registrarCanje(db, { idUsuario, puntos, cupon }) {
  await db.query(`INSERT INTO canjes (id_usuario, puntos, cupon) VALUES ($1, $2, $3)`, [idUsuario, puntos, cupon]);
}

// Gastos por mes (hora de Perú) de los últimos 12 meses: pasajes, estacionamiento y devoluciones
export async function gastosPorMes(idUsuario) {
  const { rows } = await pool.query(`
    WITH meses AS (
      SELECT to_char(m, 'YYYY-MM') AS mes FROM generate_series(
        date_trunc('month', NOW() AT TIME ZONE 'America/Lima') - INTERVAL '11 months',
        date_trunc('month', NOW() AT TIME ZONE 'America/Lima'), INTERVAL '1 month') AS m)
    SELECT m.mes,
           COALESCE((SELECT SUM(monto) FROM pagos WHERE id_usuario = $1 AND entidad = 'pasaje' AND to_char(fecha AT TIME ZONE 'America/Lima', 'YYYY-MM') = m.mes), 0) AS pasajes,
           COALESCE((SELECT SUM(monto) FROM pagos WHERE id_usuario = $1 AND entidad = 'reserva' AND to_char(fecha AT TIME ZONE 'America/Lima', 'YYYY-MM') = m.mes), 0) AS estacionamiento,
           COALESCE((SELECT SUM(monto) FROM reembolsos WHERE id_usuario = $1 AND to_char(fecha AT TIME ZONE 'America/Lima', 'YYYY-MM') = m.mes), 0) AS devuelto
      FROM meses m ORDER BY m.mes`, [idUsuario]);
  return rows;
}

// Cada pago con el código y el detalle de lo que pagó (para la lista y el PDF de comprobantes)
export async function pagosDe(idUsuario) {
  const { rows } = await pool.query(`
    SELECT g.entidad, g.id_entidad, g.codigo_operacion, g.metodo, g.monto, g.fecha,
           COALESCE(p.codigo, e.codigo) AS codigo,
           CASE WHEN g.entidad = 'pasaje' THEN r.origen || ' → ' || r.destino ELSE 'Estacionamiento · ' || e.placa END AS detalle,
           COALESCE(p.estado, e.estado) AS estado,
           (SELECT monto FROM reembolsos x WHERE x.entidad = g.entidad AND x.id_entidad = g.id_entidad) AS reembolso
      FROM pagos g
      LEFT JOIN compras_pasajes p ON g.entidad = 'pasaje' AND p.id = g.id_entidad
      LEFT JOIN rutas r ON r.id = p.id_ruta
      LEFT JOIN reservas_estacionamiento e ON g.entidad = 'reserva' AND e.id = g.id_entidad
     WHERE g.id_usuario = $1 ORDER BY g.fecha DESC`, [idUsuario]);
  return rows;
}

export async function crearResena({ idPasaje, idUsuario, estrellas, comentario }) {
  const { rows } = await pool.query(
    `INSERT INTO resenas (id_pasaje, id_usuario, estrellas, comentario) VALUES ($1, $2, $3, $4) RETURNING id, estrellas, comentario, creado`,
    [idPasaje, idUsuario, estrellas, comentario]);
  return rows[0];
}

// Reseñas: las del CRM (todas) y las de la portada (4 o 5 estrellas, con el nombre abreviado)
const SELECT_RESENA = `
  SELECT s.id, s.estrellas, s.comentario, s.creado, u.id AS id_usuario, u.nombre AS cliente,
         p.codigo AS pasaje, r.origen, r.destino
    FROM resenas s JOIN usuarios u ON u.id = s.id_usuario
    JOIN compras_pasajes p ON p.id = s.id_pasaje JOIN rutas r ON r.id = p.id_ruta`;

export async function resenas({ estrellas = 0, limite = 100 } = {}) {
  const { rows } = await pool.query(`${SELECT_RESENA} WHERE s.estrellas >= $1 ORDER BY s.creado DESC LIMIT $2`, [estrellas, limite]);
  return rows;
}

export async function resumenResenas() {
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS total, ROUND(COALESCE(AVG(estrellas), 0), 1) AS promedio,
    json_build_object('5', COUNT(*) FILTER (WHERE estrellas = 5), '4', COUNT(*) FILTER (WHERE estrellas = 4), '3', COUNT(*) FILTER (WHERE estrellas = 3),
      '2', COUNT(*) FILTER (WHERE estrellas = 2), '1', COUNT(*) FILTER (WHERE estrellas = 1)) AS por_estrellas FROM resenas`);
  return rows[0];
}

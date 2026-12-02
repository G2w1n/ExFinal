// src/repositories/admin.repository.js
// Consultas de administración: resumen del día, rutas, personal, ocupación, ventas, bitácora y campañas
import { pool } from '../config/db.js';
import { VERSION } from './imagenes.repository.js';

const AHORA = `(NOW() AT TIME ZONE 'America/Lima')`;

export async function resumen({ pasajes, reservas, cajeroId }) {
  const { rows } = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM compras_pasajes WHERE $1 AND fecha_salida::date = ${AHORA}::date AND estado IN ('pagado', 'registrado')) AS salen_hoy,
      (SELECT COUNT(*)::int FROM compras_pasajes WHERE $1 AND hora_llegada::date = ${AHORA}::date AND estado IN ('pagado', 'abordado')) AS llegan_hoy,
      (SELECT COUNT(*)::int FROM reservas_estacionamiento WHERE $2 AND fecha_hora_entrada::date = ${AHORA}::date AND estado <> 'cancelado') AS ingresos_estac_hoy,
      (SELECT COALESCE(SUM(monto), 0) FROM pagos WHERE (($1 AND entidad = 'pasaje') OR ($2 AND entidad = 'reserva'))
         AND (fecha AT TIME ZONE 'America/Lima')::date = ${AHORA}::date) AS ventas_hoy,
      (SELECT COUNT(*)::int FROM compras_pasajes WHERE $1 AND estado = 'registrado')
        + (SELECT COUNT(*)::int FROM reservas_estacionamiento WHERE $2 AND estado = 'registrado') AS pendientes_pago,
      (SELECT COUNT(*)::int FROM reservas_estacionamiento WHERE $2 AND estado = 'pagado' AND fecha_hora_entrada < ${AHORA} + INTERVAL '6 hours') AS por_preparar,
      (SELECT ROUND(COALESCE(AVG(estrellas), 0), 1) FROM resenas) AS resenas_promedio,
      (SELECT COUNT(*)::int FROM resenas) AS resenas_total,
      (SELECT row_to_json(c) FROM (SELECT id, monto_inicial, apertura FROM cajas WHERE cajero_id = $3 AND estado = 'abierta') c) AS mi_caja`,
    [pasajes, reservas, cajeroId]);
  return rows[0];
}

// Próximas salidas (48 h) con su ocupación
export async function proximasSalidas() {
  const { rows } = await pool.query(`
    SELECT r.id AS id_ruta, r.origen, r.destino, p.fecha_salida, COUNT(*)::int AS vendidos, ${VERSION('destino', 'r.id')} AS imagen_v
      FROM compras_pasajes p JOIN rutas r ON r.id = p.id_ruta
     WHERE p.estado <> 'cancelado' AND p.fecha_salida BETWEEN ${AHORA} AND ${AHORA} + INTERVAL '48 hours'
     GROUP BY r.id, p.fecha_salida ORDER BY p.fecha_salida LIMIT 8`);
  return rows;
}

// ----- Rutas y precios -----
export async function rutas() {
  const { rows } = await pool.query(`
    SELECT r.id, r.origen, r.destino, r.duracion_horas, to_char(r.hora_salida, 'HH24:MI') AS hora_salida, r.precio_semicama, r.precio_cama, r.activo,
           (SELECT COUNT(*)::int FROM compras_pasajes p WHERE p.id_ruta = r.id AND p.estado <> 'cancelado' AND p.fecha_salida >= ${AHORA}) AS vendidos_futuros
      FROM rutas r ORDER BY r.activo DESC, r.origen, r.destino`);
  return rows;
}

export async function crearRuta(d) {
  const { rows } = await pool.query(
    `INSERT INTO rutas (origen, destino, duracion_horas, hora_salida, precio_semicama, precio_cama) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [d.origen, d.destino, d.duracion, d.salida, d.semicama, d.cama]);
  return rows[0].id;
}

export async function actualizarRuta(id, d) {
  const { rowCount } = await pool.query(
    `UPDATE rutas SET duracion_horas = $2, hora_salida = $3, precio_semicama = $4, precio_cama = $5, activo = $6 WHERE id = $1`,
    [id, d.duracion, d.salida, d.semicama, d.cama, d.activo]);
  return rowCount > 0;
}

// ----- Personal -----
export async function personal(modulos) {
  const { rows } = await pool.query(`
    SELECT u.id, u.nombre, u.correo, u.activo, u.creado,
           COALESCE((SELECT json_object_agg(r.modulo, r.rol) FROM usuario_rol r WHERE r.id_usuario = u.id), '{}'::json) AS roles
      FROM usuarios u
     WHERE EXISTS (SELECT 1 FROM usuario_rol r WHERE r.id_usuario = u.id AND r.modulo = ANY($1) AND r.rol IN ('administrador', 'empleado'))
     ORDER BY u.activo DESC, u.nombre`, [modulos]);
  return rows;
}

export async function crearEmpleado(db, { nombre, correo, passwordHash, modulo, rol }) {
  const { rows } = await db.query(`INSERT INTO usuarios (nombre, correo, password_hash) VALUES ($1, $2, $3) RETURNING id`, [nombre, correo, passwordHash]);
  const id = rows[0].id;
  const otro = modulo === 'transandino' ? 'aeropuerto' : 'transandino';
  await db.query(`INSERT INTO usuario_rol (id_usuario, modulo, rol) VALUES ($1, $2, $3), ($1, $4, 'cliente')`, [id, modulo, rol, otro]);
  return id;
}

export async function cambiarRol(id, modulo, rol) {
  await pool.query(`INSERT INTO usuario_rol (id_usuario, modulo, rol) VALUES ($1, $2, $3)
                    ON CONFLICT (id_usuario, modulo) DO UPDATE SET rol = EXCLUDED.rol`, [id, modulo, rol]);
}

export async function cambiarActivo(id, activo) {
  await pool.query(`UPDATE usuarios SET activo = $2 WHERE id = $1`, [id, activo]);
}

// ----- Ocupación: asientos vendidos por ruta y día -----
export async function ocupacion(desde, dias) {
  const { rows } = await pool.query(`
    SELECT r.id AS id_ruta, r.origen, r.destino, to_char(d, 'YYYY-MM-DD') AS fecha,
           (SELECT COUNT(*)::int FROM compras_pasajes p WHERE p.id_ruta = r.id AND p.estado <> 'cancelado' AND p.fecha_salida::date = d::date) AS vendidos
      FROM rutas r, generate_series($1::date, $1::date + ($2::int - 1), INTERVAL '1 day') AS d
     WHERE r.activo ORDER BY r.origen, r.destino, d`, [desde, dias]);
  return rows;
}

// ----- Reportes de ventas (pagos menos devoluciones) -----
export async function ventas({ desde, hasta, pasajes, reservas }) {
  const filtro = `(fecha AT TIME ZONE 'America/Lima')::date BETWEEN $1::date AND $2::date AND (($3 AND entidad = 'pasaje') OR ($4 AND entidad = 'reserva'))`;
  const params = [desde, hasta, pasajes, reservas];
  const [porDia, porRuta, porMetodo, totales] = await Promise.all([
    pool.query(`SELECT to_char(fecha AT TIME ZONE 'America/Lima', 'YYYY-MM-DD') AS dia,
                       COALESCE(SUM(monto) FILTER (WHERE entidad = 'pasaje'), 0) AS pasajes,
                       COALESCE(SUM(monto) FILTER (WHERE entidad = 'reserva'), 0) AS estacionamiento, COUNT(*)::int AS operaciones
                  FROM pagos WHERE ${filtro} GROUP BY 1 ORDER BY 1`, params),
    pool.query(`SELECT r.origen || ' → ' || r.destino AS ruta, COUNT(*)::int AS pasajes, COALESCE(SUM(g.monto), 0) AS total
                  FROM pagos g JOIN compras_pasajes p ON g.entidad = 'pasaje' AND p.id = g.id_entidad JOIN rutas r ON r.id = p.id_ruta
                 WHERE (g.fecha AT TIME ZONE 'America/Lima')::date BETWEEN $1::date AND $2::date AND $3
                 GROUP BY 1 ORDER BY total DESC`, [desde, hasta, pasajes]),
    pool.query(`SELECT metodo, COUNT(*)::int AS operaciones, COALESCE(SUM(monto), 0) AS total FROM pagos WHERE ${filtro} GROUP BY 1 ORDER BY total DESC`, params),
    pool.query(`SELECT COALESCE(SUM(monto), 0) AS bruto, COUNT(*)::int AS operaciones,
                       (SELECT COALESCE(SUM(monto), 0) FROM reembolsos WHERE ${filtro}) AS devuelto FROM pagos WHERE ${filtro}`, params),
  ]);
  return { porDia: porDia.rows, porRuta: porRuta.rows, porMetodo: porMetodo.rows, totales: totales.rows[0] };
}

// ----- Bitácora: cada cambio de estado con quién y cuándo -----
export async function bitacora({ entidad = '', buscar = '', pasajes, reservas, limite = 200 }) {
  const patron = `%${buscar.replace(/[\\%_]/g, '\\$&')}%`;
  const { rows } = await pool.query(`
    SELECT h.id, h.entidad, h.estado, h.nota, h.fecha, u.nombre AS usuario, COALESCE(p.codigo, e.codigo) AS codigo
      FROM estados_historial h
      LEFT JOIN usuarios u ON u.id = h.usuario_id
      LEFT JOIN compras_pasajes p ON h.entidad = 'pasaje' AND p.id = h.id_entidad
      LEFT JOIN reservas_estacionamiento e ON h.entidad = 'reserva' AND e.id = h.id_entidad
     WHERE (($3 AND h.entidad = 'pasaje') OR ($4 AND h.entidad = 'reserva')) AND ($1 = '' OR h.entidad = $1)
       AND ($2 = '%%' OR COALESCE(p.codigo, e.codigo) ILIKE $2 OR u.nombre ILIKE $2 OR h.nota ILIKE $2)
     ORDER BY h.fecha DESC LIMIT $5`, [entidad, patron, pasajes, reservas, limite]);
  return rows;
}

// ----- Campañas del CRM -----
export async function campanas() {
  const { rows } = await pool.query(`
    SELECT ca.id, ca.nombre, ca.segmento, ca.mensaje, ca.cupon, ca.creado, u.nombre AS autor,
           (SELECT COUNT(*)::int FROM campana_clientes cc WHERE cc.id_campana = ca.id) AS clientes,
           c.porcentaje, to_char(c.vigente_hasta, 'YYYY-MM-DD') AS vigente_hasta, c.usos,
           (SELECT COUNT(*)::int FROM compras_pasajes p WHERE p.cupon = ca.cupon) AS compras
      FROM campanas ca JOIN usuarios u ON u.id = ca.id_autor LEFT JOIN cupones c ON c.codigo = ca.cupon
     ORDER BY ca.creado DESC`);
  return rows;
}

export async function crearCampana(db, { nombre, segmento, mensaje, cupon, idAutor, clientes }) {
  const { rows } = await db.query(`INSERT INTO campanas (nombre, segmento, mensaje, cupon, id_autor) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [nombre, segmento, mensaje, cupon, idAutor]);
  const id = rows[0].id;
  await db.query(`INSERT INTO campana_clientes (id_campana, id_usuario) SELECT $1, unnest($2::int[])`, [id, clientes]);
  return id;
}

// ----- Indicadores del negocio medidos en la base (para la sustentación) -----
export async function negocio() {
  const { rows } = await pool.query(`
    WITH ventas AS (SELECT COALESCE(SUM(monto), 0) AS total, COUNT(*)::int AS operaciones FROM pagos),
         cusco AS (SELECT p.id, EXISTS (SELECT 1 FROM reservas_estacionamiento e WHERE e.id_pasaje = p.id AND e.estado <> 'cancelado') AS enlazado
                     FROM compras_pasajes p JOIN rutas r ON r.id = p.id_ruta WHERE r.destino = 'Cusco' AND p.estado <> 'cancelado'),
         salidas AS (SELECT id_ruta, fecha_salida, COUNT(*) AS vendidos FROM compras_pasajes WHERE estado <> 'cancelado' GROUP BY 1, 2)
    SELECT (SELECT total FROM ventas) AS ventas, (SELECT operaciones FROM ventas) AS operaciones,
           (SELECT COUNT(*)::int FROM compras_pasajes WHERE estado <> 'cancelado') AS pasajes,
           (SELECT COUNT(*)::int FROM reservas_estacionamiento WHERE estado <> 'cancelado') AS reservas,
           (SELECT COUNT(*)::int FROM cusco) AS pasajes_cusco, (SELECT COUNT(*)::int FROM cusco WHERE enlazado) AS enlazados,
           (SELECT ROUND(COALESCE(AVG(estrellas), 0), 2) FROM resenas) AS satisfaccion, (SELECT COUNT(*)::int FROM resenas) AS resenas,
           (SELECT ROUND(COALESCE(AVG(vendidos) / 40.0, 0), 4) FROM salidas) AS ocupacion,
           (SELECT COUNT(*)::int FROM compras_pasajes WHERE estado = 'cancelado')
             + (SELECT COUNT(*)::int FROM reservas_estacionamiento WHERE estado = 'cancelado') AS cancelados,
           (SELECT COUNT(*)::int FROM compras_pasajes) + (SELECT COUNT(*)::int FROM reservas_estacionamiento) AS registros,
           (SELECT COALESCE(SUM(monto), 0) FROM reembolsos) AS devuelto,
           (SELECT COUNT(DISTINCT id_usuario)::int FROM pagos) AS clientes_que_pagan,
           (SELECT COUNT(*)::int FROM estados_historial) AS cambios_trazados`);
  return rows[0];
}

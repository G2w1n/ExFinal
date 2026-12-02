// src/admin/PanelInicio.jsx
// Lo primero que ve el personal: el resumen del día con contadores animados, las próximas salidas y accesos rápidos
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { adminApi, imagenesApi } from '../api/servicios.api.js';
import { Carga } from '../components/Carga.jsx';
import { Numero } from '../components/Numero.jsx';
import { Estrellas } from '../components/Estrellas.jsx';
import { useFondoEscena } from '../components/FotoEscena.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { ESCENA } from '../hooks/useFotos.js';
import { fechaHora, soles } from '../utils/formato.js';

const tarjeta = (i) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 * i, type: 'spring', stiffness: 220, damping: 22 } });

export function PanelInicio({ nombre }) {
  const { datos: d, error, cargando, recargar } = useCarga(() => adminApi.resumen(), [], { cadaSegundos: 60 });
  const fondo = useFondoEscena(d?.atiende?.pasajes ? ESCENA.bus : ESCENA.aeropuerto);
  const hora = new Date().toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false });
  const saludo = Number(hora.slice(0, 2)) < 12 ? 'Buenos días' : Number(hora.slice(0, 2)) < 19 ? 'Buenas tardes' : 'Buenas noches';
  const kpis = d ? [
    d.atiende.pasajes && { icono: '🚌', titulo: 'Salen hoy', valor: d.salen_hoy, enlace: '/app/transandino/panel' },
    d.atiende.pasajes && { icono: '🏁', titulo: 'Llegan hoy a destino', valor: d.llegan_hoy, enlace: '/app/transandino/panel' },
    d.atiende.reservas && { icono: '🅿', titulo: 'Ingresos al estacionamiento hoy', valor: d.ingresos_estac_hoy, enlace: '/app/aeropuerto/panel' },
    d.atiende.reservas && { icono: '🧹', titulo: 'Espacios por preparar (6 h)', valor: d.por_preparar, enlace: '/app/aeropuerto/tablero', alerta: d.por_preparar > 0 },
    { icono: '💰', titulo: 'Ventas de hoy', valor: d.ventas_hoy, formato: soles, enlace: '/app/admin/reportes' },
    { icono: '⏳', titulo: 'Pendientes de pago', valor: d.pendientes_pago, enlace: '/app/caja', alerta: d.pendientes_pago > 0 },
  ].filter(Boolean) : [];
  return (
    <div className="panel-inicio">
      <motion.section className={`panel-hero ${fondo.clase}`} style={fondo.estilo} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {fondo.credito}
        <p className="carrusel-kicker">{saludo} · {hora}</p>
        <h2>{nombre.split(' ')[0]}, así va el día</h2>
        <div className="panel-hero-datos">
          {d?.mi_caja ? <span className="pastilla ok">Tu caja está abierta desde {new Date(d.mi_caja.apertura).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span>
            : <Link className="pastilla" to="/app/caja">Tu caja está cerrada · abrir</Link>}
          {d && <span className="pastilla"><Estrellas valor={Number(d.resenas_promedio)} tamano={13} /> {d.resenas_promedio} de 5 · {d.resenas_total} reseñas</span>}
        </div>
      </motion.section>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        <div className="kpis">
          {kpis.map((k, i) => (
            <motion.div key={k.titulo} {...tarjeta(i)} whileHover={{ y: -4 }}>
              <Link to={k.enlace} className={`kpi ${k.alerta ? 'alerta' : ''}`}>
                <span className="kpi-icono" aria-hidden="true">{k.icono}</span>
                <strong><Numero valor={k.valor} formato={k.formato} /></strong>
                <span>{k.titulo}</span>
              </Link>
            </motion.div>
          ))}
        </div>
        {d?.proximas_salidas?.length > 0 && (
          <section className="tarjeta">
            <h2>Próximas salidas (48 h)</h2>
            <ul className="salidas">
              {d.proximas_salidas.map((s, i) => (
                <motion.li key={`${s.id_ruta}-${s.fecha_salida}`} {...tarjeta(i)}>
                  {s.imagen_v ? <img src={imagenesApi.url('destino', s.id_ruta, s.imagen_v)} alt="" width="96" height="60" loading="lazy" /> : <span className="salida-sin-foto" aria-hidden="true">🚌</span>}
                  <div>
                    <strong>{s.origen} → {s.destino}</strong>
                    <span>{fechaHora(s.fecha_salida)} · {s.vendidos} de 40 asientos</span>
                    <span className="barra-ocupacion" aria-hidden="true"><motion.span initial={{ width: 0 }} animate={{ width: `${(s.vendidos / 40) * 100}%` }} transition={{ duration: 0.9 }} /></span>
                  </div>
                </motion.li>
              ))}
            </ul>
          </section>
        )}
      </Carga>
    </div>
  );
}

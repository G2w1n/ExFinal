// src/crm/Resenas.jsx
// CRM: lo que opinan los clientes de sus viajes (promedio, reparto por estrellas y cada comentario)
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { Avatar } from '../components/Avatar.jsx';
import { Carga } from '../components/Carga.jsx';
import { Estrellas } from '../components/Estrellas.jsx';
import { Numero } from '../components/Numero.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { momento } from '../utils/formato.js';

export function Resenas() {
  const { datos, error, cargando, recargar } = useCarga(() => adminApi.resenas());
  const r = datos?.resumen;
  return (
    <Pagina modulo="crm" titulo="Reseñas de los viajes" intro="Las calificaciones que dejan los clientes después de viajar.">
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        {r && (
          <div className="resenas-resumen tarjeta">
            <div className="resenas-promedio">
              <strong><Numero valor={Number(r.promedio)} formato={(n) => n.toFixed(1)} /></strong>
              <Estrellas valor={Number(r.promedio)} tamano={22} />
              <span>{r.total} reseñas</span>
            </div>
            <ul className="resenas-barras">
              {[5, 4, 3, 2, 1].map((n) => (
                <li key={n}><span>{n} ★</span>
                  <span className="barra-ocupacion"><motion.span initial={{ width: 0 }} animate={{ width: `${r.total ? (r.por_estrellas[n] / r.total) * 100 : 0}%` }} transition={{ duration: 0.8, delay: (5 - n) * 0.08 }} /></span>
                  <span>{r.por_estrellas[n]}</span></li>
              ))}
            </ul>
          </div>
        )}
        <ul className="lista-resenas">
          {datos?.resenas.map((s, i) => (
            <motion.li key={s.id} className={`tarjeta resena ${s.estrellas <= 3 ? 'atencion' : ''}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.05 }}>
              <Avatar id={s.id_usuario} nombre={s.cliente} tamano={40} />
              <div>
                <p><Link to={`/app/crm/clientes/${s.id_usuario}`}><strong>{s.cliente}</strong></Link> · {s.origen} → {s.destino} · <span className="nota">{s.pasaje} · {momento(s.creado)}</span></p>
                <Estrellas valor={s.estrellas} tamano={16} />
                {s.comentario && <p className="resena-comentario">“{s.comentario}”</p>}
              </div>
            </motion.li>
          ))}
        </ul>
      </Carga>
    </Pagina>
  );
}

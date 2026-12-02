// src/admin/Bitacora.jsx
// Administradores: cada cambio de estado de pasajes y reservas, con quién lo hizo y cuándo
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { Carga } from '../components/Carga.jsx';
import { Estado } from '../components/Estado.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { momento } from '../utils/formato.js';

export function Bitacora() {
  const [entidad, setEntidad] = useState('');
  const [texto, setTexto] = useState('');
  const [buscar, setBuscar] = useState('');
  useEffect(() => { const t = setTimeout(() => setBuscar(texto), 300); return () => clearTimeout(t); }, [texto]);
  const { datos, error, cargando, recargar } = useCarga(() => adminApi.bitacora({ entidad, buscar }), [entidad, buscar]);
  return (
    <Pagina modulo="admin" titulo="Bitácora" intro="Quién cambió qué y cuándo: compras, pagos, cancelaciones con reembolso, abordajes y salidas.">
      <div className="filtros">
        <label className="visualmente-oculto" htmlFor="bitacora-buscar">Buscar</label>
        <input id="bitacora-buscar" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Código, persona o palabra (p. ej. reembolso)" />
        <select aria-label="Tipo" value={entidad} onChange={(e) => setEntidad(e.target.value)}>
          <option value="">Pasajes y reservas</option><option value="pasaje">Solo pasajes</option><option value="reserva">Solo reservas</option>
        </select>
      </div>
      <Carga cargando={cargando} error={error} reintentar={recargar} vacio={datos?.length === 0} textoVacio="No hay cambios con ese filtro.">
        <ol className="bitacora">
          {datos?.map((h, i) => (
            <motion.li key={h.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 15) * 0.025 }}>
              <span className={`bitacora-punto punto-${h.entidad}`} aria-hidden="true" />
              <div>
                <p><strong>{h.codigo}</strong> <Estado valor={h.estado} /> <span className="nota">{momento(h.fecha)}</span></p>
                <p>{h.nota ?? '—'} · <span className="nota">{h.usuario ?? 'Sistema'}</span></p>
              </div>
            </motion.li>
          ))}
        </ol>
      </Carga>
    </Pagina>
  );
}

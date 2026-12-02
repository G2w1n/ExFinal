// src/admin/Ocupacion.jsx
// Personal de TransAndino: asientos vendidos por ruta y día (mapa de calor), con alerta cuando quedan pocos
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { Carga } from '../components/Carga.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { hoyEnLima } from '../utils/formato.js';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const POCOS = 5;

export function Ocupacion() {
  const [desde, setDesde] = useState(hoyEnLima());
  const { datos, error, cargando, recargar } = useCarga(() => adminApi.ocupacion(desde, 14), [desde]);
  const { rutas, fechas } = useMemo(() => {
    const filas = datos?.filas ?? [];
    const rutas = [...new Map(filas.map((f) => [f.id_ruta, `${f.origen} → ${f.destino}`])).entries()];
    return { rutas, fechas: [...new Set(filas.map((f) => f.fecha))] };
  }, [datos]);
  const celda = (id, fecha) => datos?.filas.find((f) => f.id_ruta === id && f.fecha === fecha)?.vendidos ?? 0;
  const total = datos?.total ?? 40;
  const casiLlenos = (datos?.filas ?? []).filter((f) => total - f.vendidos <= POCOS && f.vendidos > 0);

  return (
    <Pagina modulo="transandino" titulo="Ocupación por viaje" intro="Cuántos de los 40 asientos se vendieron en cada salida de los próximos 14 días."
      acciones={<label className="filtro-fecha">Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value || hoyEnLima())} /></label>}>
      {casiLlenos.length > 0 && (
        <motion.p className="banda-alerta" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="status">
          ⚠ {casiLlenos.length} {casiLlenos.length === 1 ? 'salida tiene' : 'salidas tienen'} {POCOS} asientos libres o menos.
        </motion.p>
      )}
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        <div className="tabla-scroll">
          <table className="mapa-calor">
            <caption className="visualmente-oculto">Asientos vendidos por ruta y día</caption>
            <thead>
              <tr><th scope="col">Ruta</th>{fechas.map((f) => <th key={f} scope="col"><span>{DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()]}</span>{f.slice(8)}/{f.slice(5, 7)}</th>)}</tr>
            </thead>
            <tbody>
              {rutas.map(([id, nombre], fila) => (
                <tr key={id}>
                  <th scope="row">{nombre}</th>
                  {fechas.map((f, col) => {
                    const v = celda(id, f);
                    const nivel = v === 0 ? 0 : Math.min(4, Math.ceil((v / total) * 4));
                    return (
                      <motion.td key={f} className={`calor-${nivel} ${total - v <= POCOS && v > 0 ? 'casi-lleno' : ''}`}
                        title={`${nombre} · ${f}: ${v} vendidos, ${total - v} libres`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(fila * 0.04 + col * 0.015, 0.8) }}>{v || ''}</motion.td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="leyenda-calor" aria-hidden="true"><span className="calor-0" />0 <span className="calor-1" />1–10 <span className="calor-2" />11–20 <span className="calor-3" />21–30 <span className="calor-4" />31–40 · borde naranja = 5 libres o menos</p>
      </Carga>
    </Pagina>
  );
}

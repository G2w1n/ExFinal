// src/modulos/transandino/FormViaje.jsx
// Formulario compartido de Comprar y Editar pasaje: ruta, fecha, asiento y equipaje con precio en vivo
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { mensajeDeError } from '../../api/client.js';
import { publicoApi } from '../../api/servicios.api.js';
import { pasajesApi } from '../../api/servicios.api.js';
import { Desglose } from '../../components/Desglose.jsx';
import { hoyEnLima } from '../../utils/formato.js';
import { MapaAsientos } from './MapaAsientos.jsx';
import { Calendario } from './Calendario.jsx';
import { FotoDestino } from '../../components/FotoDestino.jsx';

// Cupón de descuento: se valida en el servidor y el precio se recalcula con él
function Cupon({ viaje, setViaje }) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [revisando, setRevisando] = useState(false);
  async function aplicar() {
    if (!codigo.trim()) return;
    setRevisando(true); setError('');
    try {
      const c = await publicoApi.cupon(codigo.trim());
      setViaje((v) => ({ ...v, cupon: c.codigo, cupon_info: c }));
      setCodigo('');
    } catch (err) { setError(mensajeDeError(err)); } finally { setRevisando(false); }
  }
  return (
    <div className="cupon">
      <AnimatePresence mode="wait" initial={false}>
        {viaje.cupon ? (
          <motion.p key="ok" className="cupon-aplicado" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
            <span aria-hidden="true">🏷</span> <strong>{viaje.cupon}</strong> · {viaje.cupon_info?.descripcion}
            <button type="button" className="btn-fila" onClick={() => setViaje((v) => ({ ...v, cupon: '', cupon_info: null }))}>Quitar</button>
          </motion.p>
        ) : (
          <motion.div key="form" className="cupon-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <label htmlFor="cupon">¿Tienes un cupón?</label>
            <div className="fila-cupon">
              <input id="cupon" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="Ej. CUSCO10" autoComplete="off"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); aplicar(); } }} aria-invalid={Boolean(error)} aria-describedby="cupon-error" />
              <button type="button" className="btn btn-borde" onClick={aplicar} disabled={revisando}>{revisando ? 'Revisando…' : 'Aplicar'}</button>
            </div>
            {error && <p id="cupon-error" className="error-campo" role="alert">{error}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FormViaje({ viaje, setViaje, propio = null, permitirIdaVuelta = false }) {
  const [rutas, setRutas] = useState([]);
  const [ocupados, setOcupados] = useState([]);
  const [cotizacion, setCotizacion] = useState(null);

  useEffect(() => { pasajesApi.rutas().then(setRutas).catch(() => setRutas([])); }, []);

  // Asientos vendidos de ese viaje (sin contar el del propio pasaje al editar)
  useEffect(() => {
    if (!viaje.id_ruta || !viaje.fecha) return;
    pasajesApi.asientos(viaje.id_ruta, viaje.fecha)
      .then((r) => setOcupados(r.ocupados.filter((n) => !(propio && n === propio.asiento && String(propio.id_ruta) === String(viaje.id_ruta) && propio.fecha === viaje.fecha))))
      .catch(() => setOcupados([]));
  }, [viaje.id_ruta, viaje.fecha, propio]);

  // El precio lo calcula el servidor: con los precios de la ruta, el cupón y el descuento de ida y vuelta
  useEffect(() => {
    if (!viaje.asiento) { setCotizacion(null); return undefined; }
    const t = setTimeout(() => pasajesApi.cotizar({ id_ruta: viaje.id_ruta, asiento: viaje.asiento, equipaje_kg: viaje.equipaje_kg,
      cupon: viaje.cupon || undefined, ida_vuelta: Boolean(viaje.ida_vuelta) })
      .then((c) => setCotizacion(viaje.ida_vuelta ? { ...c, nota: 'Precio por tramo: la vuelta lleva el mismo descuento.' } : c)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [viaje.id_ruta, viaje.asiento, viaje.equipaje_kg, viaje.cupon, viaje.ida_vuelta]);

  const ruta = rutas.find((r) => String(r.id) === String(viaje.id_ruta));
  const regreso = ruta && rutas.find((r) => r.origen === ruta.destino && r.destino === ruta.origen);
  return (
    <div className="form-viaje">
      <div className="fila-3">
        <label>Ruta
          <select value={viaje.id_ruta} onChange={(e) => setViaje({ ...viaje, id_ruta: e.target.value, asiento: null })} required>
            <option value="">Elige la ruta</option>
            {rutas.map((r) => <option key={r.id} value={r.id}>{r.origen} → {r.destino}</option>)}
          </select>
        </label>
        <label>Fecha de viaje
          <input type="date" min={hoyEnLima()} value={viaje.fecha} onChange={(e) => setViaje({ ...viaje, fecha: e.target.value, asiento: null })} required />
          <small>O elígela en el calendario.</small>
        </label>
        <label>Equipaje (kg)
          <input type="number" min="0" max="100" step="1" value={viaje.equipaje_kg} onChange={(e) => setViaje({ ...viaje, equipaje_kg: e.target.value })} />
          <small>20 kg incluidos; S/ 4 por kg extra.</small>
        </label>
      </div>
      {ruta && <FotoDestino ruta={ruta} />}
      {viaje.id_ruta && <Calendario idRuta={viaje.id_ruta} valor={viaje.fecha} onCambiar={(fecha) => setViaje({ ...viaje, fecha, asiento: null })} />}
      {ruta && <p className="dato-ruta">Sale a las <strong>{ruta.hora_salida}</strong> · viaje de <strong>{ruta.duracion_horas} h</strong></p>}
      {viaje.id_ruta && viaje.fecha && <MapaAsientos ocupados={ocupados} elegido={viaje.asiento} onElegir={(n) => setViaje({ ...viaje, asiento: n })} />}
      {permitirIdaVuelta && regreso && (
        <div className={`ida-vuelta ${viaje.ida_vuelta ? 'activa' : ''}`}>
          <label className="interruptor">
            <input type="checkbox" checked={Boolean(viaje.ida_vuelta)} onChange={(e) => setViaje({ ...viaje, ida_vuelta: e.target.checked })} />
            <span aria-hidden="true" />
            Comprar también el regreso {regreso.origen} → {regreso.destino} <strong className="etiqueta-ahorro">−10 %</strong>
          </label>
          <AnimatePresence>
            {viaje.ida_vuelta && (
              <motion.label initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                Fecha del regreso (sale {regreso.hora_salida})
                <input type="date" min={viaje.fecha || hoyEnLima()} value={viaje.fecha_vuelta ?? ''} onChange={(e) => setViaje({ ...viaje, fecha_vuelta: e.target.value })} required />
                <small>Te damos el mismo asiento si está libre; si no, el primero libre.</small>
              </motion.label>
            )}
          </AnimatePresence>
        </div>
      )}
      {viaje.asiento && !propio && <Cupon viaje={viaje} setViaje={setViaje} />}
      <Desglose cotizacion={cotizacion} />
    </div>
  );
}

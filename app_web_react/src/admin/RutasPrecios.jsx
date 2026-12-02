// src/admin/RutasPrecios.jsx
// Administrador de TransAndino: rutas, horarios y precios por tipo de asiento, sin tocar la base de datos
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { mensajeDeError } from '../api/client.js';
import { Carga } from '../components/Carga.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import { useCarga } from '../hooks/useCarga.js';

const VACIA = { origen: '', destino: '', duracion_horas: '', hora_salida: '20:00', precio_semicama: 60, precio_cama: 85 };

function FilaRuta({ r, onGuardada }) {
  const avisar = useAvisos();
  const [f, setF] = useState({ hora_salida: r.hora_salida, duracion_horas: r.duracion_horas, precio_semicama: r.precio_semicama, precio_cama: r.precio_cama });
  const cambio = ['hora_salida', 'duracion_horas', 'precio_semicama', 'precio_cama'].some((k) => String(f[k]) !== String(r[k]));
  async function guardar(extra = {}) {
    try {
      const nueva = await adminApi.actualizarRuta(r.id, { ...f, ...extra });
      avisar(`${r.origen} → ${r.destino} actualizada.`);
      onGuardada(nueva);
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }
  return (
    <tr className={r.activo ? '' : 'inactiva'}>
      <th scope="row">{r.origen} → {r.destino}<small>{r.vendidos_futuros} pasajes vendidos por viajar</small></th>
      <td><input type="time" aria-label="Hora de salida" value={f.hora_salida} onChange={(e) => setF({ ...f, hora_salida: e.target.value })} /></td>
      <td><input type="number" aria-label="Duración en horas" min="0.5" step="0.5" value={f.duracion_horas} onChange={(e) => setF({ ...f, duracion_horas: e.target.value })} /></td>
      <td><input type="number" aria-label="Precio semicama" min="1" step="1" value={f.precio_semicama} onChange={(e) => setF({ ...f, precio_semicama: e.target.value })} /></td>
      <td><input type="number" aria-label="Precio cama" min="1" step="1" value={f.precio_cama} onChange={(e) => setF({ ...f, precio_cama: e.target.value })} /></td>
      <td>
        <label className="interruptor pequeno"><input type="checkbox" checked={r.activo} onChange={(e) => guardar({ activo: e.target.checked })} /><span aria-hidden="true" />{r.activo ? 'Activa' : 'Pausada'}</label>
      </td>
      <td>{cambio && <button type="button" className="btn btn-ta aparece" onClick={() => guardar()}>Guardar</button>}</td>
    </tr>
  );
}

export function RutasPrecios() {
  const avisar = useAvisos();
  const { datos, error, cargando, recargar, setDatos } = useCarga(() => adminApi.rutas());
  const [nueva, setNueva] = useState(null);
  async function crear(e) {
    e.preventDefault();
    try {
      const r = await adminApi.crearRuta(nueva);
      setDatos((rs) => [...rs, r]);
      setNueva(null);
      avisar(`Ruta ${r.origen} → ${r.destino} creada. Ya se puede vender.`);
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }
  return (
    <Pagina modulo="transandino" titulo="Rutas y precios" intro="Cambia horarios y precios; el nuevo precio vale para las próximas compras. Pausar una ruta la oculta al vender."
      acciones={<button type="button" className="btn btn-ta" onClick={() => setNueva(nueva ? null : VACIA)}>{nueva ? 'Cerrar' : '+ Nueva ruta'}</button>}>
      <AnimatePresence>
        {nueva && (
          <motion.form className="tarjeta formulario fila-form" onSubmit={crear} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <label>Origen<input value={nueva.origen} onChange={(e) => setNueva({ ...nueva, origen: e.target.value })} required /></label>
            <label>Destino<input value={nueva.destino} onChange={(e) => setNueva({ ...nueva, destino: e.target.value })} required /></label>
            <label>Sale<input type="time" value={nueva.hora_salida} onChange={(e) => setNueva({ ...nueva, hora_salida: e.target.value })} required /></label>
            <label>Horas<input type="number" min="0.5" step="0.5" value={nueva.duracion_horas} onChange={(e) => setNueva({ ...nueva, duracion_horas: e.target.value })} required /></label>
            <label>Semicama S/<input type="number" min="1" value={nueva.precio_semicama} onChange={(e) => setNueva({ ...nueva, precio_semicama: e.target.value })} required /></label>
            <label>Cama S/<input type="number" min="1" value={nueva.precio_cama} onChange={(e) => setNueva({ ...nueva, precio_cama: e.target.value })} required /></label>
            <button className="btn btn-ta" type="submit">Crear ruta</button>
          </motion.form>
        )}
      </AnimatePresence>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        <div className="tabla-scroll">
          <table className="tabla tabla-editable">
            <thead><tr><th>Ruta</th><th>Sale</th><th>Horas</th><th>Semicama (S/)</th><th>Cama (S/)</th><th>Estado</th><th /></tr></thead>
            <tbody>{datos?.map((r) => <FilaRuta key={`${r.id}-${r.activo}-${r.precio_semicama}-${r.precio_cama}-${r.hora_salida}`} r={r} onGuardada={(n) => setDatos((rs) => rs.map((x) => (x.id === n.id ? n : x)))} />)}</tbody>
          </table>
        </div>
      </Carga>
    </Pagina>
  );
}

// src/modulos/transandino/MisPasajes.jsx
// Consulta de TransAndino: los pasajes del cliente con su estado y acciones
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { mensajeDeError } from '../../api/client.js';
import { imagenesApi, pasajesApi } from '../../api/servicios.api.js';
import { motion } from 'framer-motion';
import { DialogoResena } from '../../components/DialogoResena.jsx';
import { Estrellas } from '../../components/Estrellas.jsx';
import { Carga } from '../../components/Carga.jsx';
import { DialogoPago } from '../../components/DialogoPago.jsx';
import { Estado } from '../../components/Estado.jsx';
import { Historial } from '../../components/Historial.jsx';
import { Pagina } from '../../components/Pagina.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAvisos } from '../../context/AvisosContext.jsx';
import { useCarga } from '../../hooks/useCarga.js';
import { fechaHora, puedeReservarEstacionamiento, soles } from '../../utils/formato.js';

export function MisPasajes() {
  const { tiene } = useAuth();
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => pasajesApi.mios());
  const [pagando, setPagando] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [calificando, setCalificando] = useState(null);
  // El cliente puede cancelar un pasaje pagado (con reembolso) hasta 24 h antes de la salida
  const horasHasta = (f) => (Date.parse(`${f.replace(' ', 'T')}-05:00`) - Date.now()) / 36e5;
  const puedeCancelar = (p) => p.estado === 'registrado' || (p.estado === 'pagado' && horasHasta(p.fecha_salida) >= 24);

  async function verHistorial(p) {
    if (abierto === p.id) return setAbierto(null);
    setAbierto(p.id);
    setHistorial(await pasajesApi.historial(p.id).catch(() => []));
  }

  async function cancelar(p) {
    const pagado = p.estado === 'pagado';
    if (!confirm(pagado ? `¿Cancelar el pasaje ${p.codigo}? Te devolvemos ${soles(p.precio)} al mismo medio de pago.` : `¿Cancelar el pasaje ${p.codigo}?`)) return;
    try {
      const r = await pasajesApi.cancelar(p.id);
      avisar(r.reembolso ? `Pasaje ${p.codigo} cancelado · reembolso de ${soles(r.reembolso)} en camino.` : `Pasaje ${p.codigo} cancelado.`);
      recargar({ silencioso: true });
    } catch (err) {
      avisar(mensajeDeError(err), 'error');
    }
  }

  async function pagar(metodo) {
    await pasajesApi.pagar(pagando.id, metodo);
    avisar(`Pago aprobado · ${pagando.codigo}`);
    setPagando(null);
    recargar({ silencioso: true });
  }

  return (
    <Pagina modulo="transandino" titulo="Mis pasajes" acciones={<Link className="btn btn-ta" to="/app/transandino/comprar">Comprar pasaje</Link>}>
      <Carga cargando={cargando} error={error} reintentar={recargar} vacio={datos?.length === 0} textoVacio="Aún no compras pasajes.">
        <ul className="lista-tarjetas">
          {datos?.map((p, i) => (
            <motion.li key={p.id} className="tarjeta item item-con-foto" layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
              {p.imagen_v && <img className="item-foto" src={imagenesApi.url('destino', p.id_ruta, p.imagen_v)} alt="" loading="lazy" width="320" height="180" />}
              <div className="item-cab">
                <div>
                  <p className="item-codigo">{p.codigo}</p>
                  <h2>{p.origen} → {p.destino}</h2>
                  <p className="item-detalle">Sale {fechaHora(p.fecha_salida)} · llega {fechaHora(p.hora_llegada)} · asiento {p.asiento} ({p.tipo_asiento}) · {p.equipaje_kg} kg</p>
                  {p.reserva_codigo && <p className="item-enlace">Estacionamiento {p.reserva_codigo} · <Estado valor={p.reserva_estado} /></p>}
                  <p className="item-chips">
                    {p.cupon && <span className="chip chip-cupon">🏷 {p.cupon} · −{soles(p.descuento)}</span>}
                    {p.vuelta_codigo && <span className="chip">Ida · regreso {p.vuelta_codigo}</span>}
                    {p.ida_codigo && <span className="chip">Regreso de {p.ida_codigo}</span>}
                    {p.reembolso && <span className="chip chip-reembolso">Reembolsado {soles(p.reembolso)}</span>}
                    {p.resena && <span className="chip chip-resena"><Estrellas valor={p.resena} tamano={13} /></span>}
                  </p>
                </div>
                <div className="item-lado"><Estado valor={p.estado} /><strong>{soles(p.precio)}</strong></div>
              </div>
              <div className="acciones">
                {p.estado === 'registrado' && <button type="button" className="btn btn-ta" onClick={() => setPagando(p)}>Pagar</button>}
                {p.estado === 'registrado' && <Link className="btn btn-borde" to={`/app/transandino/pasajes/${p.id}/editar`}>Editar</Link>}
                {!p.reserva_codigo && puedeReservarEstacionamiento(p) && tiene('aeropuerto', 'cliente') && (
                  <Link className="btn btn-aero" to={`/app/aeropuerto/reservar?pasaje=${p.id}`}>Reservar estacionamiento</Link>
                )}
                {p.estado === 'abordado' && !p.resena && <button type="button" className="btn btn-acento" onClick={() => setCalificando(p)}>★ Calificar viaje</button>}
                {puedeCancelar(p) && <button type="button" className="btn btn-peligro" onClick={() => cancelar(p)}>{p.estado === 'pagado' ? 'Cancelar y reembolsar' : 'Cancelar'}</button>}
                {['pagado', 'abordado'].includes(p.estado) && <Link className="btn btn-borde" to={`/app/comprobante/pasaje/${p.id}`}>Comprobante</Link>}
                <button type="button" className="btn btn-borde" aria-expanded={abierto === p.id} onClick={() => verHistorial(p)}>Seguimiento</button>
              </div>
              {abierto === p.id && <Historial pasos={historial} />}
            </motion.li>
          ))}
        </ul>
      </Carga>
      {calificando && <DialogoResena pasaje={calificando} onCerrar={() => setCalificando(null)} onListo={() => { setCalificando(null); recargar({ silencioso: true }); }} />}
      {pagando && (
        <DialogoPago abierto concepto={`Pasaje ${pagando.codigo}`} monto={pagando.precio} onPagar={pagar} onCerrar={() => setPagando(null)} />
      )}
    </Pagina>
  );
}

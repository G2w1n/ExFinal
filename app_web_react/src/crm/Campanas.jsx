// src/crm/Campanas.jsx
// CRM: enviar a un tipo de cliente un aviso con un cupón de descuento; se ve cuántos lo usaron
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { mensajeDeError } from '../api/client.js';
import { Carga } from '../components/Carga.jsx';
import { Confeti } from '../components/Confeti.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { momento } from '../utils/formato.js';

const SEGMENTOS = [['todos', 'Todos los clientes'], ['frecuente', 'Frecuentes (3 viajes o más)'], ['regular', 'Regulares'], ['nuevo', 'Nuevos (últimos 30 días)'], ['inactivo', 'Inactivos (90 días sin viajar)']];
const VACIA = { nombre: '', segmento: 'frecuente', mensaje: '', porcentaje: 10, dias: 30 };

export function Campanas() {
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => adminApi.campanas());
  const [f, setF] = useState(VACIA);
  const [enviada, setEnviada] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    try {
      const c = await adminApi.crearCampana(f);
      avisar(`Campaña enviada a ${c.clientes} clientes con el cupón ${c.cupon}.`);
      setF(VACIA); setEnviada(true); setTimeout(() => setEnviada(false), 2200);
      recargar({ silencioso: true });
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }
  return (
    <Pagina modulo="crm" titulo="Campañas" intro="El aviso le llega a cada cliente en sus notificaciones, con un cupón que solo se usa en TransAndino.">
      <div className="rejilla-2">
        <form className="tarjeta formulario" onSubmit={enviar}>
          {enviada && <Confeti cantidad={24} />}
          <h2>Nueva campaña</h2>
          <label>Nombre<input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required minLength={3} maxLength={80} placeholder="Ej. Fin de año" /></label>
          <label>Para<select value={f.segmento} onChange={(e) => setF({ ...f, segmento: e.target.value })}>{SEGMENTOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          <label>Mensaje<textarea value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} required minLength={5} maxLength={250} rows={3} placeholder="Viaja a Cusco en diciembre con descuento." /></label>
          <div className="fila-2">
            <label>Descuento (%)<input type="number" min="1" max="50" value={f.porcentaje} onChange={(e) => setF({ ...f, porcentaje: e.target.value })} required /></label>
            <label>Vale por (días)<input type="number" min="1" max="365" value={f.dias} onChange={(e) => setF({ ...f, dias: e.target.value })} required /></label>
          </div>
          <div className="vista-aviso" aria-live="polite"><span aria-hidden="true">🔔</span> {f.mensaje || 'Así verá el cliente el aviso.'} <em>Usa el cupón …</em></div>
          <button className="btn btn-acento" type="submit">Enviar campaña</button>
        </form>
        <section>
          <h2 className="titulo-seccion">Enviadas</h2>
          <Carga cargando={cargando} error={error} reintentar={recargar} vacio={datos?.length === 0} textoVacio="Todavía no hay campañas.">
            <ul className="lista-campanas">
              <AnimatePresence initial={false}>
                {datos?.map((c) => (
                  <motion.li key={c.id} className="tarjeta campana" layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                    <div className="campana-cab"><strong>{c.nombre}</strong><span className="cupon-porcentaje pequeno">−{c.porcentaje}%</span></div>
                    <p>{c.mensaje}</p>
                    <p className="nota">{SEGMENTOS.find(([v]) => v === c.segmento)?.[1]} · {c.clientes} clientes · cupón <strong>{c.cupon}</strong> · usado {c.usos} {c.usos === 1 ? 'vez' : 'veces'}</p>
                    <p className="nota">{c.autor} · {momento(c.creado)} · vale hasta el {c.vigente_hasta?.split('-').reverse().join('/')}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </Carga>
        </section>
      </div>
    </Pagina>
  );
}

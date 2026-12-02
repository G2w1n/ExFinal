// src/components/DialogoResena.jsx
// Calificar un viaje ya hecho: estrellas + comentario (se ve en el CRM y, si es bueno, en la portada)
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cuentaApi } from '../api/servicios.api.js';
import { mensajeDeError } from '../api/client.js';
import { useAvisos } from '../context/AvisosContext.jsx';
import { Estrellas, TEXTO_ESTRELLAS } from './Estrellas.jsx';
import { Confeti } from './Confeti.jsx';

export function DialogoResena({ pasaje, onCerrar, onListo }) {
  const avisar = useAvisos();
  const ref = useRef(null);
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [gracias, setGracias] = useState(false);

  useEffect(() => { if (pasaje && !ref.current?.open) ref.current?.showModal(); }, [pasaje]);

  async function enviar(e) {
    e.preventDefault();
    if (!estrellas) return avisar('Elige de 1 a 5 estrellas.', 'error');
    setEnviando(true);
    try {
      await cuentaApi.resenar({ id_pasaje: pasaje.id, estrellas, comentario });
      setGracias(true);
      setTimeout(() => { ref.current?.close(); onListo?.(); }, 1600);
    } catch (err) { avisar(mensajeDeError(err), 'error'); } finally { setEnviando(false); }
  }

  if (!pasaje) return null;
  return (
    <dialog ref={ref} className="dialogo dialogo-resena" aria-labelledby="titulo-resena" onClose={onCerrar}>
      <AnimatePresence mode="wait">
        {gracias ? (
          <motion.div key="gracias" className="resena-gracias" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <Confeti cantidad={28} />
            <p className="resena-emoji" aria-hidden="true">🙌</p>
            <h2>¡Gracias por tu opinión!</h2>
            <p>Nos ayuda a mejorar cada viaje.</p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={enviar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h2 id="titulo-resena">¿Qué tal tu viaje?</h2>
            <p className="nota">{pasaje.codigo} · {pasaje.origen} → {pasaje.destino}</p>
            <Estrellas valor={estrellas} onCambiar={setEstrellas} tamano={38} etiqueta="Tu calificación" />
            <p className="resena-texto" aria-live="polite">{TEXTO_ESTRELLAS[estrellas] || 'Toca una estrella'}</p>
            <label>Comentario (opcional)
              <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} rows={3}
                placeholder="¿Qué te gustó? ¿Qué mejorarías?" />
            </label>
            <div className="acciones">
              <button type="submit" className="btn btn-ta" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar calificación'}</button>
              <button type="button" className="btn btn-borde" onClick={() => ref.current?.close()}>Ahora no</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </dialog>
  );
}

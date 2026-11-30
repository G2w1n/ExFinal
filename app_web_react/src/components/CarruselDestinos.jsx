// src/components/CarruselDestinos.jsx
// Carrusel vertical de lugares turísticos (fotos guardadas en Neon) junto al formulario de compra.
// · Baja solo y sin cortes; se pausa con el mouse, el teclado o el botón, y se queda quieto
//   cuando el cliente ya eligió su asiento (para no distraerlo al pagar).
// · Primero muestra los lugares del destino elegido, con su precio desde y la duración del viaje.
// · Clic en una foto: se ve en grande, con flechas, y el botón «Viajar a …» elige esa ruta.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { pasajesApi } from '../api/servicios.api.js';
import { useFotos } from '../hooks/useFotos.js';
import { soles } from '../utils/formato.js';

const SEGUNDOS_POR_FOTO = 5;
const PRECIO_DESDE = 60; // semicama, el más económico (lo confirma el servidor al cotizar)
const horas = (h) => `${String(h).replace('.', ',')} h`;

export function CarruselDestinos({ idRuta, onElegirRuta, quieto = false }) {
  const { porCiudad, buscar } = useFotos();
  const { data: rutas = [] } = useQuery({ queryKey: ['rutas-publicas'], queryFn: pasajesApi.rutas, staleTime: 10 * 60 * 1000 });
  const [pausado, setPausado] = useState(false);
  const [abierta, setAbierta] = useState(null); // índice de la foto en grande
  const dialogo = useRef(null);
  const ventana = useRef(null);
  const ruta = rutas.find((r) => String(r.id) === String(idRuta));

  // La mejor ruta para llegar a una ciudad: la elegida si ya va ahí; si no, la del mismo origen o la más corta
  const rutaHacia = (ciudad) => {
    if (ruta?.destino === ciudad) return ruta;
    const posibles = rutas.filter((r) => r.destino === ciudad).sort((a, b) => a.duracion_horas - b.duracion_horas);
    return posibles.find((r) => r.origen === ruta?.origen) ?? posibles[0] ?? null;
  };

  const fotos = useMemo(() => {
    const lista = [];
    const agregar = (f) => { if (f?.url && !lista.some((x) => x.url === f.url)) lista.push(f); };
    const deCiudad = (ciudad, destacada) => {
      const r = rutaHacia(ciudad);
      if (r?.imagen_v) agregar({ ...buscar('destino', r.id), nombre: ciudad, ciudad, dato: `Ruta ${r.origen} → ${r.destino}`, destacada });
      (porCiudad[ciudad] ?? []).forEach((l) => agregar({ ...l, destacada }));
    };
    if (ruta) deCiudad(ruta.destino, true);
    [...new Set([...rutas.map((r) => r.destino), ...Object.keys(porCiudad)])].forEach((c) => deCiudad(c, false));
    return lista.map((f) => ({ ...f, viaje: rutaHacia(f.ciudad) }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [porCiudad, rutas, ruta?.id]);

  // Ver en grande con <dialog> (Esc cierra; ← → cambian de foto)
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierta !== null && !d.open) d.showModal();
    if (abierta === null && d.open) d.close();
  }, [abierta]);
  // Al volver el foco a una foto (cerrar el visor) el navegador desplaza la ventana: se regresa arriba
  const alInicio = () => requestAnimationFrame(() => { if (ventana.current) ventana.current.scrollTop = 0; });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { alInicio(); }, [ruta?.id, quieto]);
  const mover = (paso) => setAbierta((i) => (i + paso + fotos.length) % fotos.length);

  if (fotos.length < 2) return null;
  const grande = abierta !== null ? fotos[abierta] : null;

  function viajar(f) {
    onElegirRuta?.(f.viaje.id);
    setAbierta(null);
  }

  return (
    <aside className="carrusel-destinos" aria-label="Lugares turísticos de los destinos">
      <header className="carrusel-cab">
        <p className="carrusel-kicker">{quieto ? 'Tu viaje' : 'Inspírate'}</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2 key={ruta?.destino ?? 'todos'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {ruta ? `Lo que te espera en ${ruta.destino}` : 'Destinos que te esperan'}
          </motion.h2>
        </AnimatePresence>
        {!quieto && (
          <button type="button" className="carrusel-pausa" onClick={() => setPausado(!pausado)} aria-pressed={pausado}
            aria-label={pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel'}>{pausado ? '▶' : '❚❚'}</button>
        )}
      </header>

      <div ref={ventana} className={`carrusel-ventana ${pausado ? 'pausado' : ''} ${quieto ? 'en-reposo' : ''}`}>
        <motion.div key={ruta?.id ?? 'todos'} className="carrusel-pista" style={{ '--duracion': `${fotos.length * SEGUNDOS_POR_FOTO}s` }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          {[0, 1].map((copia) => (
            <ul key={copia} className="carrusel-lista" aria-hidden={copia === 1 || undefined}>
              {fotos.map((f, i) => (
                <li key={`${copia}-${i}`} className={`carrusel-foto ${f.destacada ? 'destacada' : ''}`}>
                  <button type="button" className="carrusel-boton" tabIndex={copia === 1 ? -1 : undefined} onClick={() => setAbierta(i)}
                    aria-label={`Ver ${f.nombre} en grande`}>
                    <img src={f.url} alt="" loading="lazy" width="600" height="450" />
                    <span className="carrusel-texto">
                      {f.destacada && <span className="carrusel-chip">Tu destino</span>}
                      <strong>{f.nombre}</strong>
                      <span>{f.ciudad}</span>
                      {f.viaje && <span className="carrusel-precio">Desde {soles(PRECIO_DESDE)} · {horas(f.viaje.duracion_horas)} desde {f.viaje.origen}</span>}
                    </span>
                    <span className="carrusel-lupa" aria-hidden="true">⤢</span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </motion.div>
      </div>
      {quieto && <p className="carrusel-nota">Carrusel en pausa mientras completas tu compra.</p>}

      <dialog ref={dialogo} className="dialogo visor-foto" aria-label={grande ? grande.nombre : 'Foto'} onClose={() => { setAbierta(null); alInicio(); }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); }}
        onClick={(e) => { if (e.target === dialogo.current) setAbierta(null); }}>
        {grande && (
          <div className="visor-contenido">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img key={grande.url} src={grande.url} alt={`${grande.nombre}, ${grande.ciudad}`} className="visor-imagen"
                initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
            </AnimatePresence>
            <button type="button" className="visor-flecha izquierda" onClick={() => mover(-1)} aria-label="Foto anterior">‹</button>
            <button type="button" className="visor-flecha derecha" onClick={() => mover(1)} aria-label="Foto siguiente">›</button>
            <button type="button" className="visor-cerrar" onClick={() => setAbierta(null)} aria-label="Cerrar">✕</button>
            <div className="visor-info">
              <div>
                <p className="carrusel-kicker">{grande.ciudad} · {abierta + 1} de {fotos.length}</p>
                <h2>{grande.nombre}</h2>
                {grande.dato && <p>{grande.dato}</p>}
                {grande.credito && <small className="credito-foto">Foto: {grande.credito}</small>}
              </div>
              {grande.viaje && (
                ruta?.id === grande.viaje.id
                  ? <span className="visor-elegida">✓ Ya elegiste {grande.viaje.origen} → {grande.viaje.destino}</span>
                  : (
                    <button type="button" className="btn btn-acento" onClick={() => viajar(grande)}>
                      Viajar a {grande.ciudad} · {grande.viaje.origen} → {grande.viaje.destino}
                    </button>
                  )
              )}
            </div>
          </div>
        )}
      </dialog>
    </aside>
  );
}

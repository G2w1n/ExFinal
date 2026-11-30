// src/components/CarruselDestinos.jsx
// Carrusel vertical de paisajes (fotos guardadas en Neon) junto al formulario de compra.
// Sube solo y sin cortes; se pausa con el mouse o el teclado. Si la persona prefiere menos
// movimiento, queda quieto y se puede desplazar. Primero muestra los lugares del destino elegido.
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { pasajesApi } from '../api/servicios.api.js';
import { CIUDAD_DE_PAISAJE, PAISAJES, PAISAJES_POR_CIUDAD, useFotos } from '../hooks/useFotos.js';

const SEGUNDOS_POR_FOTO = 5;

export function CarruselDestinos({ idRuta }) {
  const { buscar, escenas, listo } = useFotos();
  const { data: rutas = [] } = useQuery({ queryKey: ['rutas-publicas'], queryFn: pasajesApi.rutas, staleTime: 10 * 60 * 1000 });
  const [pausado, setPausado] = useState(false);
  const ruta = rutas.find((r) => String(r.id) === String(idRuta));

  const fotos = useMemo(() => {
    const lista = [];
    const agregar = (f) => { if (f?.url && !lista.some((x) => x.url === f.url)) lista.push(f); };
    // 1) La foto de la ruta elegida y los paisajes de su ciudad
    if (ruta) {
      agregar({ ...buscar('destino', ruta.id), nombre: ruta.destino, lugar: `${ruta.origen} → ${ruta.destino}`, destacada: true });
      (PAISAJES_POR_CIUDAD[ruta.destino] ?? []).forEach((id) => agregar({ ...buscar('escena', id), nombre: escenas[id], lugar: ruta.destino, destacada: true }));
    }
    // 2) El resto de paisajes y las fotos de los demás destinos
    PAISAJES.forEach((id) => agregar({ ...buscar('escena', id), nombre: escenas[id], lugar: CIUDAD_DE_PAISAJE[id] }));
    rutas.forEach((r) => r.imagen_v && agregar({ ...buscar('destino', r.id), nombre: r.destino, lugar: `${r.origen} → ${r.destino}` }));
    return lista;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, rutas, ruta?.id, escenas]);

  if (fotos.length < 2) return null;
  const duracion = `${fotos.length * SEGUNDOS_POR_FOTO}s`;

  return (
    <aside className="carrusel-destinos" aria-label="Destinos turísticos">
      <header className="carrusel-cab">
        <p className="carrusel-kicker">Inspírate</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2 key={ruta?.destino ?? 'todos'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {ruta ? `Lo que te espera en ${ruta.destino}` : 'Destinos que te esperan'}
          </motion.h2>
        </AnimatePresence>
        <button type="button" className="carrusel-pausa" onClick={() => setPausado(!pausado)} aria-pressed={pausado}
          aria-label={pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel'}>
          {pausado ? '▶' : '❚❚'}
        </button>
      </header>
      <div className={`carrusel-ventana ${pausado ? 'pausado' : ''}`}>
        {/* La lista va dos veces para que el movimiento sea continuo; la copia se oculta a los lectores de pantalla */}
        <div key={ruta?.id ?? 'todos'} className="carrusel-pista" style={{ '--duracion': duracion }}>
          {[0, 1].map((copia) => (
            <ul key={copia} className="carrusel-lista" aria-hidden={copia === 1 || undefined}>
              {fotos.map((f, i) => (
                <li key={`${copia}-${i}`} className={`carrusel-foto ${f.destacada ? 'destacada' : ''}`}>
                  <img src={f.url} alt={copia === 0 ? `${f.nombre}, ${f.lugar}` : ''} loading="lazy" width="600" height="400" />
                  <div className="carrusel-texto">
                    {f.destacada && <span className="carrusel-chip">Tu destino</span>}
                    <strong>{f.nombre}</strong>
                    <span>{f.lugar}</span>
                  </div>
                  {f.credito && <small className="credito-foto">Foto: {f.credito}</small>}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </aside>
  );
}

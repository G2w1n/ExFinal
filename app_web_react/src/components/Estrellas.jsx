// src/components/Estrellas.jsx
// Estrellas: de solo lectura (valor) o para elegir (onCambiar), con teclado y animación al pasar el mouse
import { useState } from 'react';
import { motion } from 'framer-motion';

export function Estrellas({ valor = 0, onCambiar, tamano = 22, etiqueta = 'Calificación' }) {
  const [sobre, setSobre] = useState(0);
  const mostrar = sobre || valor;
  if (!onCambiar) {
    return (
      <span className="estrellas" role="img" aria-label={`${valor} de 5 estrellas`} style={{ fontSize: tamano }}>
        {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= Math.round(valor) ? 'llena' : ''} aria-hidden="true">★</span>)}
      </span>
    );
  }
  return (
    <div className="estrellas elegir" role="radiogroup" aria-label={etiqueta} onMouseLeave={() => setSobre(0)} style={{ fontSize: tamano }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.button key={n} type="button" role="radio" aria-checked={valor === n} aria-label={`${n} estrella${n > 1 ? 's' : ''}`}
          className={n <= mostrar ? 'llena' : ''} onMouseEnter={() => setSobre(n)} onClick={() => onCambiar(n)}
          whileHover={{ scale: 1.25, rotate: -8 }} whileTap={{ scale: 0.9 }}
          animate={valor === n ? { scale: [1, 1.35, 1] } : {}} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>★</motion.button>
      ))}
    </div>
  );
}

export const TEXTO_ESTRELLAS = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', '¡Excelente!'];

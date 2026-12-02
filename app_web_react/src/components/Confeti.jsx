// src/components/Confeti.jsx
// Lluvia corta de confeti para celebrar (pago aprobado, puntos canjeados). Sin movimiento si la persona lo prefiere.
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { menosMovimiento } from '../utils/movimiento.js';

const COLORES = ['#1f6b45', '#1d5fa8', '#f2994a', '#e8c547', '#a1395a', '#3ddc84'];

export function Confeti({ cantidad = 36, activo = true }) {
  // Posiciones fijas por montaje (useMemo): cada pieza cae con su propio ángulo, giro y retraso
  const piezas = useMemo(() => Array.from({ length: cantidad }, (_, i) => ({
    x: ((i * 37) % 100), giro: (i * 47) % 360, retraso: (i % 12) * 0.05, deriva: ((i * 29) % 60) - 30, color: COLORES[i % COLORES.length], ancho: 6 + (i % 3) * 3,
  })), [cantidad]);
  if (!activo || menosMovimiento()) return null;
  return (
    <div className="confeti" aria-hidden="true">
      {piezas.map((p, i) => (
        <motion.span key={i} style={{ left: `${p.x}%`, background: p.color, width: p.ancho, height: p.ancho * 0.45 }}
          initial={{ y: -20, opacity: 1, rotate: p.giro }}
          animate={{ y: 360, x: p.deriva, opacity: 0, rotate: p.giro + 540 }}
          transition={{ duration: 1.8, delay: p.retraso, ease: 'easeOut' }} />
      ))}
    </div>
  );
}

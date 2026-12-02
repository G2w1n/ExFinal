// src/admin/InicioCliente.jsx
// Inicio del cliente: una foto del destino, su saludo y tres atajos animados
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useFondoEscena } from '../components/FotoEscena.jsx';
import { PAISAJES } from '../hooks/useFotos.js';

const ATAJOS = [
  ['/app/transandino/comprar', '🎟', 'Comprar pasaje', 'Elige ruta, fecha y asiento'],
  ['/app/mis-viajes', '🗺', 'Mis viajes', 'Pasaje y estacionamiento juntos'],
  ['/app/perfil', '⭐', 'Puntos y cupones', 'Junta puntos con cada viaje'],
];

export function InicioCliente({ nombre }) {
  const fondo = useFondoEscena(PAISAJES[0]);
  return (
    <div className="inicio-cliente">
      <motion.section className={`panel-hero alto ${fondo.clase}`} style={fondo.estilo} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
        {fondo.credito}
        <p className="carrusel-kicker">Viaje a Cusco</p>
        <h2>¿A dónde vamos, {nombre.split(' ')[0]}?</h2>
        <p>Compra tu pasaje y deja reservado tu estacionamiento en un solo paso.</p>
      </motion.section>
      <div className="atajos">
        {ATAJOS.map(([ruta, icono, titulo, texto], i) => (
          <motion.div key={ruta} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }} whileHover={{ y: -6, scale: 1.02 }}>
            <Link to={ruta} className="atajo">
              <span className="atajo-icono" aria-hidden="true">{icono}</span>
              <strong>{titulo}</strong>
              <span>{texto}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

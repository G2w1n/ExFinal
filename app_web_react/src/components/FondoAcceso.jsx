// src/components/FondoAcceso.jsx
// Pantallas de acceso: una foto de los destinos de fondo que se acerca despacio (Ken Burns)
import { useFondoEscena } from './FotoEscena.jsx';
import { PAISAJES } from '../hooks/useFotos.js';

export function FondoAcceso({ indice = 0 }) {
  const fondo = useFondoEscena(PAISAJES[indice]);
  if (!fondo.clase) return null;
  return <div className="fondo-acceso" style={fondo.estilo} aria-hidden="true">{fondo.credito}</div>;
}

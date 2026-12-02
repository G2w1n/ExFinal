// src/perfil/CuentaCliente.jsx
// En «Mi perfil» del cliente: pasajero frecuente (puntos, nivel, canje), mis cupones y mis gastos
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cuentaApi } from '../api/servicios.api.js';
import { mensajeDeError } from '../api/client.js';
import { Carga } from '../components/Carga.jsx';
import { Confeti } from '../components/Confeti.jsx';
import { Numero } from '../components/Numero.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { soles } from '../utils/formato.js';
import { descargarCSV, descargarTablaPDF } from '../utils/exportar.js';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const nombreMes = (m) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;
const ICONO_NIVEL = { Explorador: '🧭', Viajero: '🎒', 'Cóndor andino': '🦅' };

function PasajeroFrecuente() {
  const avisar = useAvisos();
  const { datos: p, error, cargando, recargar } = useCarga(() => cuentaApi.puntos());
  const [canjeado, setCanjeado] = useState(null);
  async function canjear() {
    try {
      const r = await cuentaApi.canjear();
      setCanjeado(r);
      avisar(`¡Listo! Tu cupón ${r.codigo} te da ${r.porcentaje} % de descuento.`);
      recargar({ silencioso: true });
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }
  return (
    <section className="tarjeta frecuente">
      {canjeado && <Confeti />}
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        {p && (
          <>
            <div className="frecuente-cab">
              <motion.span className="frecuente-icono" aria-hidden="true" initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14 }}>{ICONO_NIVEL[p.nivel.nombre]}</motion.span>
              <div>
                <p className="carrusel-kicker">Pasajero frecuente</p>
                <h2>{p.nivel.nombre}</h2>
                <p className="nota">{p.viajes} viajes · 1 punto por cada {soles(p.solesPorPunto)} pagados</p>
              </div>
              <p className="frecuente-puntos"><strong><Numero valor={p.disponibles} /></strong><span>puntos</span></p>
            </div>
            {p.nivel.siguiente && (
              <div className="barra-nivel" role="progressbar" aria-valuenow={Math.round(p.nivel.progreso * 100)} aria-valuemin={0} aria-valuemax={100}
                aria-label={`Progreso hacia ${p.nivel.siguiente}`}>
                <motion.span initial={{ width: 0 }} animate={{ width: `${Math.round(p.nivel.progreso * 100)}%` }} transition={{ duration: 1.1, ease: 'easeOut' }} />
              </div>
            )}
            <p className="nota">{p.nivel.siguiente ? `Te faltan ${p.nivel.faltan} puntos para ser ${p.nivel.siguiente}.` : 'Llegaste al nivel más alto. ¡Gracias por viajar con nosotros!'}</p>
            <div className="acciones">
              <button type="button" className="btn btn-acento" disabled={p.disponibles < p.canje.puntos} onClick={canjear}>
                Canjear {p.canje.puntos} puntos por {p.canje.porcentaje} % de descuento
              </button>
            </div>
            {canjeado && <p className="cupon-nuevo">Tu cupón: <strong>{canjeado.codigo}</strong> · vale hasta el {canjeado.vigente_hasta.split('-').reverse().join('/')}</p>}
          </>
        )}
      </Carga>
    </section>
  );
}

function MisCupones() {
  const avisar = useAvisos();
  const { datos, error, cargando, recargar } = useCarga(() => cuentaApi.cupones());
  const copiar = (c) => navigator.clipboard?.writeText(c).then(() => avisar(`Copiaste ${c}. Pégalo al comprar tu pasaje.`, 'info'));
  return (
    <section className="tarjeta">
      <h2>Mis cupones</h2>
      <Carga cargando={cargando} error={error} reintentar={recargar} vacio={datos?.length === 0} textoVacio="Por ahora no tienes cupones. Junta puntos para canjear uno.">
        <ul className="lista-cupones">
          {datos?.map((c, i) => (
            <motion.li key={c.codigo} className={`cupon-tarjeta ${c.agotado ? 'agotado' : ''}`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <span className="cupon-porcentaje">−{c.porcentaje}%</span>
              <div>
                <strong>{c.codigo}</strong>
                <span>{c.descripcion}</span>
                <small>Vale hasta el {c.vigente_hasta.split('-').reverse().join('/')}{c.personal ? ' · solo para ti' : ''}</small>
              </div>
              <button type="button" className="btn-fila" onClick={() => copiar(c.codigo)} disabled={c.agotado}>{c.agotado ? 'Agotado' : 'Copiar'}</button>
            </motion.li>
          ))}
        </ul>
      </Carga>
    </section>
  );
}

function MisGastos({ nombre }) {
  const { datos: g, error, cargando, recargar } = useCarga(() => cuentaApi.gastos());
  const serie = g?.meses.map((m) => ({ mes: nombreMes(m.mes), Pasajes: Number(m.pasajes), Estacionamiento: Number(m.estacionamiento) })) ?? [];
  const filas = g?.pagos.map((p) => ({ fecha: new Date(p.fecha).toLocaleDateString('es-PE'), codigo: p.codigo, detalle: p.detalle, metodo: p.metodo,
    monto: soles(p.monto), reembolso: p.reembolso ? soles(p.reembolso) : '' })) ?? [];
  const COLUMNAS = [['fecha', 'Fecha'], ['codigo', 'Código'], ['detalle', 'Detalle'], ['metodo', 'Medio de pago'], ['monto', 'Monto'], ['reembolso', 'Reembolso']];
  return (
    <section className="tarjeta gastos">
      <div className="cabecera-seccion">
        <h2>Mis gastos</h2>
        {filas.length > 0 && (
          <div className="acciones">
            <button type="button" className="btn btn-borde" onClick={() => descargarTablaPDF({ nombre: 'mis-pagos.pdf', titulo: 'Historial de pagos', subtitulo: nombre,
              columnas: COLUMNAS, filas, pie: `Pagado ${soles(g.total)} · devuelto ${soles(g.devuelto)} · neto ${soles(g.neto)}` })}>⬇ PDF</button>
            <button type="button" className="btn btn-borde" onClick={() => descargarCSV('mis-pagos.csv', COLUMNAS, filas)}>⬇ Excel</button>
          </div>
        )}
      </div>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        {g && (
          <>
            <div className="indicadores">
              <div className="indicador"><span>Pagado</span><strong><Numero valor={g.total} formato={soles} /></strong></div>
              <div className="indicador"><span>Devuelto</span><strong><Numero valor={g.devuelto} formato={soles} /></strong></div>
              <div className="indicador"><span>Neto</span><strong><Numero valor={g.neto} formato={soles} /></strong></div>
            </div>
            <div className="grafico" style={{ height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--linea)" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `S/ ${v}`} width={56} />
                  <Tooltip formatter={(v) => soles(v)} />
                  <Bar dataKey="Pasajes" stackId="g" fill="var(--ta, #1f6b45)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Estacionamiento" stackId="g" fill="var(--aero, #1d5fa8)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="lista-simple">
              {g.pagos.slice(0, 6).map((p) => (
                <li key={p.codigo_operacion}><strong>{p.codigo}</strong> · {p.detalle} · {soles(p.monto)}{p.reembolso ? ` · devuelto ${soles(p.reembolso)}` : ''}</li>
              ))}
            </ul>
          </>
        )}
      </Carga>
    </section>
  );
}

export function CuentaCliente({ nombre }) {
  return (
    <div className="cuenta-cliente">
      <PasajeroFrecuente />
      <MisCupones />
      <MisGastos nombre={nombre} />
    </div>
  );
}

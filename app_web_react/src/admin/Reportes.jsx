// src/admin/Reportes.jsx
// Ventas del periodo (pagos menos devoluciones) por día, por ruta y por medio de pago; se descargan en Excel o PDF
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../api/servicios.api.js';
import { Carga } from '../components/Carga.jsx';
import { Numero } from '../components/Numero.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { hoyEnLima, soles } from '../utils/formato.js';
import { descargarCSV, descargarTablaPDF } from '../utils/exportar.js';

const hace = (dias) => new Date(Date.now() - dias * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
const METODO = { tarjeta: 'Tarjeta', billetera: 'Billetera', efectivo: 'Efectivo', pos: 'POS' };

export function Reportes() {
  const [rango, setRango] = useState({ desde: hace(29), hasta: hoyEnLima() });
  const { datos: v, error, cargando, recargar } = useCarga(() => adminApi.ventas(rango.desde, rango.hasta), [rango.desde, rango.hasta]);
  const serie = v?.porDia.map((d) => ({ dia: d.dia.slice(5).split('-').reverse().join('/'), Pasajes: Number(d.pasajes), Estacionamiento: Number(d.estacionamiento) })) ?? [];
  const neto = v ? Number(v.totales.bruto) - Number(v.totales.devuelto) : 0;
  const COLS = [['dia', 'Día'], ['pasajes', 'Pasajes (S/)'], ['estacionamiento', 'Estacionamiento (S/)'], ['operaciones', 'Operaciones']];
  const filas = v?.porDia ?? [];
  const periodo = `${rango.desde.split('-').reverse().join('/')} al ${rango.hasta.split('-').reverse().join('/')}`;

  return (
    <Pagina modulo="admin" titulo="Reportes de ventas" intro="Lo cobrado en línea y en caja de las apps que atiendes."
      acciones={v && (
        <div className="acciones">
          <button type="button" className="btn btn-borde" onClick={() => descargarCSV(`ventas-${rango.desde}-${rango.hasta}.csv`, COLS, filas)}>⬇ Excel</button>
          <button type="button" className="btn btn-borde" onClick={() => descargarTablaPDF({ nombre: `ventas-${rango.desde}-${rango.hasta}.pdf`, titulo: 'Reporte de ventas', subtitulo: periodo,
            columnas: COLS, filas, pie: `Bruto ${soles(v.totales.bruto)} · devuelto ${soles(v.totales.devuelto)} · neto ${soles(neto)} · ${v.totales.operaciones} operaciones` })}>⬇ PDF</button>
        </div>
      )}>
      <div className="filtros">
        <label>Desde <input type="date" value={rango.desde} max={rango.hasta} onChange={(e) => setRango({ ...rango, desde: e.target.value })} /></label>
        <label>Hasta <input type="date" value={rango.hasta} min={rango.desde} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} /></label>
        {[[6, '7 días'], [29, '30 días'], [89, '90 días']].map(([d, t]) => (
          <button key={d} type="button" className="btn-fila" onClick={() => setRango({ desde: hace(d), hasta: hoyEnLima() })}>{t}</button>
        ))}
      </div>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        {v && (
          <>
            <div className="indicadores">
              <div className="indicador"><span>Bruto</span><strong><Numero valor={v.totales.bruto} formato={soles} /></strong></div>
              <div className="indicador"><span>Devoluciones</span><strong><Numero valor={v.totales.devuelto} formato={soles} /></strong></div>
              <div className="indicador"><span>Neto</span><strong><Numero valor={neto} formato={soles} /></strong></div>
              <div className="indicador"><span>Operaciones</span><strong><Numero valor={v.totales.operaciones} /></strong></div>
            </div>
            <motion.section className="tarjeta" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h2>Ventas por día</h2>
              {serie.length === 0 ? <p className="vacio">No hubo ventas en este periodo.</p> : (
                <div className="grafico" style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--linea)" />
                      <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(x) => `S/ ${x}`} width={60} />
                      <Tooltip formatter={(x) => soles(x)} />
                      <Legend />
                      <Bar dataKey="Pasajes" stackId="v" fill="var(--ta, #1f6b45)" />
                      <Bar dataKey="Estacionamiento" stackId="v" fill="var(--aero, #1d5fa8)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </motion.section>
            <div className="rejilla-2">
              {v.porRuta.length > 0 && (
                <section className="tarjeta">
                  <h2>Por ruta</h2>
                  <table className="tabla"><thead><tr><th>Ruta</th><th>Pasajes</th><th>Total</th></tr></thead>
                    <tbody>{v.porRuta.map((r) => <tr key={r.ruta}><td>{r.ruta}</td><td>{r.pasajes}</td><td>{soles(r.total)}</td></tr>)}</tbody></table>
                </section>
              )}
              <section className="tarjeta">
                <h2>Por medio de pago</h2>
                <ul className="barras-metodo">
                  {v.porMetodo.map((m) => {
                    const pct = Number(v.totales.bruto) ? (Number(m.total) / Number(v.totales.bruto)) * 100 : 0;
                    return (
                      <li key={m.metodo}>
                        <span>{METODO[m.metodo] ?? m.metodo} · {m.operaciones}</span>
                        <span className="barra-ocupacion"><motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9 }} /></span>
                        <strong>{soles(m.total)}</strong>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </>
        )}
      </Carga>
    </Pagina>
  );
}

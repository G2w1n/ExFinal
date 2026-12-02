// src/negocio/IndicadoresNegocio.jsx
// Sustento de negocio y técnico: lo medido en la base (en vivo), los indicadores antes → meta, un simulador
// del caso de negocio, el costo total a 3 años frente a 5 plataformas y cuándo conviene cada una.
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../api/servicios.api.js';
import { Carga } from '../components/Carga.jsx';
import { Numero } from '../components/Numero.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { soles } from '../utils/formato.js';
import { COMPARACION, CRITERIOS, SUPUESTOS, beneficios, costoAcumulado, costoNeto3, cruce, indicadores, inversion, plataformas, recuperacion, sensibilidad } from './casoNegocio.js';

const COLOR = { medida: '#1f6b44', shopify: '#5e8e3e', woo: '#7a3e9d', wix: '#1c5fa8', boleteria: '#b5541b', odoo: '#a1395a' };
const entra = (i = 0) => ({ initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { delay: i * 0.06, duration: 0.45 } });
const AJUSTES = [
  ['pasajesMes', 'Pasajes al mes', 100, 2000, 50, (v) => v],
  ['reservasMes', 'Reservas al mes', 50, 1000, 25, (v) => v],
  ['costoHora', 'Costo por hora (S/)', 5, 30, 1, (v) => `S/ ${v}`],
  ['minutosAntes', 'Minutos por operación antes', 4, 30, 1, (v) => `${v} min`],
  ['erroresAntes', 'Reservas con error antes', 0.01, 0.15, 0.01, (v) => `${Math.round(v * 100)} %`],
  ['ventaCruzadaDespues', 'Venta cruzada con el sistema', 0.05, 0.5, 0.01, (v) => `${Math.round(v * 100)} %`],
  ['horasDesarrollo', 'Horas de desarrollo', 100, 800, 20, (v) => `${v} h`],
];

function Medido() {
  const { datos: d, error, cargando, recargar } = useCarga(() => adminApi.negocio(), [], { cadaSegundos: 60 });
  const tarjetas = d ? [
    ['Ticket promedio', d.ticket_promedio, soles, 'ventas ÷ operaciones pagadas', `${soles(d.ventas)} ÷ ${d.operaciones}`],
    ['Venta cruzada', d.venta_cruzada, (n) => `${n.toFixed(1)} %`, 'reservas enlazadas ÷ pasajes a Cusco', `${d.enlazados} ÷ ${d.pasajes_cusco}`],
    ['Satisfacción', Number(d.satisfaccion), (n) => `${n.toFixed(2)} / 5`, 'promedio de estrellas', `${d.resenas} reseñas`],
    ['Ocupación del bus', d.ocupacion, (n) => `${n.toFixed(1)} %`, 'asientos vendidos ÷ 40 por salida', 'salidas con venta'],
    ['Cancelaciones', d.tasa_cancelacion, (n) => `${n.toFixed(1)} %`, 'cancelados ÷ registros', `${d.cancelados} ÷ ${d.registros} · devuelto ${soles(d.devuelto)}`],
    ['Trazabilidad', d.cambios_trazados, (n) => String(Math.round(n)), 'cambios de estado con quién y cuándo', 'antes: 0 (cuaderno)'],
  ] : [];
  return (
    <section className="negocio-bloque">
      <div className="cabecera-seccion"><h2>Medido en nuestra base de datos <span className="pastilla-vivo">● en vivo</span></h2>
        {d && <span className="nota">Neon · {new Date(d.medido_en).toLocaleTimeString('es-PE')}</span>}</div>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        <div className="kpis">
          {tarjetas.map(([titulo, valor, formato, formula, detalle], i) => (
            <motion.div key={titulo} className="kpi kpi-formula" {...entra(i)}>
              <span>{titulo}</span>
              <strong><Numero valor={valor} formato={formato} /></strong>
              <code>{formula}</code>
              <small>{detalle}</small>
            </motion.div>
          ))}
        </div>
      </Carga>
    </section>
  );
}

function AntesDespues({ lista }) {
  return (
    <section className="negocio-bloque">
      <h2>Indicadores: antes → meta con el sistema</h2>
      <div className="antes-despues">
        {lista.map((x, i) => {
          const max = Math.max(x.antes, x.despues) || 1;
          const mejora = x.mejor === 'menos' ? (1 - x.despues / x.antes) * 100 : (x.despues / x.antes - 1) * 100;
          const fmt = (v) => (x.unidad === 'S/' ? soles(v) : `${v} ${x.unidad}`);
          return (
            <motion.article key={x.id} className="tarjeta ad" {...entra(i)}>
              <h3>{x.nombre}</h3>
              <code>{x.formula}</code>
              <div className="ad-fila"><span>Antes</span><span className="ad-barra"><motion.span className="antes" initial={{ width: 0 }} whileInView={{ width: `${(x.antes / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9 }} /></span><strong>{fmt(x.antes)}</strong></div>
              <div className="ad-fila"><span>Meta</span><span className="ad-barra"><motion.span className="despues" initial={{ width: 0 }} whileInView={{ width: `${(x.despues / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.3 }} /></span><strong>{fmt(x.despues)}</strong></div>
              <p className="ad-mejora">{x.mejor === 'menos' ? '▼' : '▲'} {Math.round(Math.abs(mejora))} % {x.mejor === 'menos' ? 'menos' : 'más'}</p>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

export function IndicadoresNegocio() {
  const [s, setS] = useState(SUPUESTOS);
  const calc = useMemo(() => ({
    ind: indicadores(s), b: beneficios(s), inv: inversion(s), meses: recuperacion(s), sens: sensibilidad(s),
    plat: plataformas(s), acum: costoAcumulado(s), neto: costoNeto3(s), cruces: cruce(s),
  }), [s]);
  const desglose = [{ nombre: 'Beneficio mensual', 'Tiempo ahorrado': calc.b.tiempo, 'Errores evitados': calc.b.errores, 'Venta cruzada (margen)': calc.b.ventaCruzada }];
  const cambiado = JSON.stringify(s) !== JSON.stringify(SUPUESTOS);

  return (
    <Pagina modulo="crm" titulo="Indicadores del negocio" intro="Sustento de negocio y técnico del proyecto: lo que medimos, lo que ahorramos, cuándo se paga y cuánto cuesta frente a otras plataformas.">
      <motion.section className="panel-hero negocio-hero" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
        <p className="carrusel-kicker">Recuperación de la inversión</p>
        <h2>El sistema se paga en <span className="cifra-grande"><Numero valor={Number.isFinite(calc.meses) ? calc.meses : 0} formato={(n) => n.toFixed(1)} /></span> meses</h2>
        <p><code>inversión ÷ beneficio neto mensual = {soles(calc.inv)} ÷ {soles(calc.b.neto)}</code></p>
        <div className="panel-hero-datos">
          {calc.sens.map((x) => <span key={x.escenario} className={`pastilla ${x.escenario === 'Esperado' ? 'ok' : ''}`}>{x.escenario}: {Number.isFinite(x.meses) ? `${x.meses} meses` : 'no se recupera'}</span>)}
        </div>
      </motion.section>

      <Medido />
      <AntesDespues lista={calc.ind} />

      <section className="negocio-bloque">
        <div className="cabecera-seccion"><h2>Simulador del caso de negocio</h2>
          {cambiado && <button type="button" className="btn btn-borde" onClick={() => setS(SUPUESTOS)}>Volver a los supuestos</button>}</div>
        <p className="nota">Supuestos estimados por el grupo (no datos auditados). Mueve los controles y todo se recalcula. Lo «medido en la base» usa los datos de prueba cargados.</p>
        <div className="rejilla-2">
          <div className="tarjeta simulador">
            {AJUSTES.map(([k, nombre, min, max, paso, fmt]) => (
              <label key={k} className="control">
                <span>{nombre} <strong>{fmt(s[k])}</strong></span>
                <input type="range" min={min} max={max} step={paso} value={s[k]} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <div className="tarjeta">
            <h3>Beneficio mensual: <Numero valor={calc.b.bruto} formato={soles} duracion={400} /></h3>
            <ul className="lista-formulas">
              <li><code>{calc.b.horasAhorradas} h × {soles(s.costoHora)}</code> = {soles(calc.b.tiempo)} <span>tiempo ahorrado</span></li>
              <li><code>{s.reservasMes} × ({Math.round(s.erroresAntes * 100)} % − {Math.round(s.erroresDespues * 100)} %) × {soles(s.costoError)}</code> = {soles(calc.b.errores)} <span>errores evitados</span></li>
              <li><code>{calc.b.reservasNuevas} reservas × {soles(s.reservaPromedio)} × {Math.round(s.margenEstacionamiento * 100)} %</code> = {soles(calc.b.ventaCruzada)} <span>venta cruzada nueva</span></li>
              <li><code>− hosting + mantenimiento</code> = −{soles(calc.b.operacion)} <span>costo de operar</span></li>
              <li className="total-formula"><strong>Beneficio neto: {soles(calc.b.neto)} / mes</strong></li>
            </ul>
            <div className="grafico" style={{ height: 110 }}>
              <ResponsiveContainer>
                <BarChart data={desglose} layout="vertical" margin={{ left: 0, right: 8 }}>
                  <XAxis type="number" hide /><YAxis type="category" dataKey="nombre" hide />
                  <Tooltip formatter={(v) => soles(v)} />
                  <Bar dataKey="Tiempo ahorrado" stackId="b" fill="#1f6b44" /><Bar dataKey="Errores evitados" stackId="b" fill="#1c5fa8" />
                  <Bar dataKey="Venta cruzada (margen)" stackId="b" fill="#f2994a" radius={[0, 6, 6, 0]} />
                  <Legend />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="negocio-bloque">
        <h2>Costo total a 3 años (TCO)</h2>
        <p className="nota">Costo acumulado mes a mes: inversión inicial + mensualidad + comisiones. Precios de referencia aproximados (US$ 1 = S/ 3.75).</p>
        <div className="tarjeta grafico" style={{ height: 340 }}>
          <ResponsiveContainer>
            <LineChart data={calc.acum} margin={{ top: 10, right: 16, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--linea)" />
              <XAxis dataKey="mes" tick={{ fontSize: 11 }} label={{ value: 'meses', position: 'insideBottomRight', offset: -2, fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `S/ ${Math.round(v / 1000)}k`} width={56} />
              <Tooltip formatter={(v, k) => [soles(v), calc.plat.find((p) => p.id === k)?.nombre]} labelFormatter={(m) => `Mes ${m}`} />
              <ReferenceLine x={Math.min(36, Math.ceil(calc.meses))} stroke="#f2994a" strokeDasharray="4 4" label={{ value: 'se recupera', fontSize: 11, fill: '#b5541b' }} />
              {calc.plat.map((p) => <Line key={p.id} type="monotone" dataKey={p.id} name={p.id} stroke={COLOR[p.id]} strokeWidth={p.id === 'medida' ? 3.5 : 1.8} dot={false} isAnimationActive animationDuration={1400} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Opción</th><th>Inicial</th><th>Mensual</th><th>TCO 3 años</th><th>Beneficio que logra (3 años)</th><th>Costo neto 3 años</th><th>A medida es más barato desde</th></tr></thead>
            <tbody>
              {[...calc.neto].sort((a, b) => a.neto3 - b.neto3).map((p) => {
                const c = calc.cruces.find((x) => x.id === p.id);
                return (
                  <tr key={p.id} className={p.id === 'medida' ? 'fila-destacada' : ''}>
                    <th scope="row"><span className="punto-color" style={{ background: COLOR[p.id] }} />{p.nombre}</th>
                    <td>{soles(p.inicial)}</td><td>{soles(p.mensual)}</td><td>{soles(p.tco3)}</td><td>{Math.round(p.cubreIntegracion * 100)} % · {soles(p.beneficio3)}</td>
                    <td><strong>{soles(p.neto3)}</strong></td>
                    <td>{p.id === 'medida' ? '—' : c?.mes === 0 ? 'el inicio' : c?.mes ? `el mes ${c.mes}` : 'no: cuesta menos, pero no integra'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="nota">Costo neto = TCO − beneficios que esa opción logra de verdad (según cuánto une pasaje y estacionamiento). Negativo = la opción genera más de lo que cuesta.</p>
      </section>

      <section className="negocio-bloque">
        <h2>¿Cuándo conviene cada opción?</h2>
        <div className="tabla-scroll">
          <table className="tabla matriz">
            <thead><tr><th>Criterio</th>{calc.plat.map((p) => <th key={p.id}>{p.nombre.split(' (')[0]}</th>)}</tr></thead>
            <tbody>
              {CRITERIOS.map((c, i) => (
                <tr key={c}><th scope="row">{c}</th>
                  {calc.plat.map((p) => { const n = COMPARACION[p.id].notas[i]; return <td key={p.id} className={`nota-${n * 2}`} aria-label={n === 1 ? 'sí' : n === 0 ? 'no' : 'en parte'}>{n === 1 ? '✓' : n === 0 ? '✗' : '½'}</td>; })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cuando">
          {calc.plat.map((p, i) => (
            <motion.article key={p.id} className="tarjeta" style={{ borderTop: `4px solid ${COLOR[p.id]}` }} {...entra(i)}>
              <h3>{p.nombre}</h3>
              <p><strong className="si">Sí conviene:</strong> {COMPARACION[p.id].si}</p>
              <p><strong className="no">No conviene:</strong> {COMPARACION[p.id].no}</p>
            </motion.article>
          ))}
        </div>
      </section>
    </Pagina>
  );
}

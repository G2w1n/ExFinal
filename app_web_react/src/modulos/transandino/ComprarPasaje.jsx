// src/modulos/transandino/ComprarPasaje.jsx
// Registro de TransAndino: comprar pasaje. El personal también vende en ventanilla (venta presencial).
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { mensajeDeError } from '../../api/client.js';
import { pasajesApi } from '../../api/servicios.api.js';
import { DialogoPago } from '../../components/DialogoPago.jsx';
import { Estado } from '../../components/Estado.jsx';
import { Pagina } from '../../components/Pagina.jsx';
import { PasosViaje } from '../../components/PasosViaje.jsx';
import { Animacion } from '../../components/Animacion.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAvisos } from '../../context/AvisosContext.jsx';
import { fechaHora, hoyEnLima, soles } from '../../utils/formato.js';
import { FormViaje } from './FormViaje.jsx';
import { Confeti } from '../../components/Confeti.jsx';
import { CarruselDestinos } from '../../components/CarruselDestinos.jsx';

export function ComprarPasaje() {
  const { tiene } = useAuth();
  const avisar = useAvisos();
  const [params] = useSearchParams();
  const esPersonal = tiene('transandino', 'administrador', 'empleado');
  const [viaje, setViaje] = useState({ id_ruta: params.get('ruta') ?? '', fecha: params.get('fecha') ?? hoyEnLima(), asiento: null, equipaje_kg: 15 });
  const [correoCliente, setCorreoCliente] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [comprado, setComprado] = useState(null);
  const [vuelta, setVuelta] = useState(null);
  const [pagando, setPagando] = useState(false);

  async function comprar(e) {
    e.preventDefault();
    if (!viaje.asiento) return setError('Elige tu asiento en el mapa.');
    setEnviando(true);
    setError('');
    try {
      const datos = { ...viaje, cupon: viaje.cupon || undefined, correo_cliente: esPersonal ? correoCliente : undefined };
      if (viaje.ida_vuelta) {
        if (!viaje.fecha_vuelta) { setEnviando(false); return setError('Elige la fecha del regreso.'); }
        const r = await pasajesApi.idaVuelta(datos);
        setComprado(r.ida); setVuelta(r.vuelta);
        avisar(`Ida y vuelta registrados · ${r.ida.codigo} y ${r.vuelta.codigo}`);
      } else {
        const p = await pasajesApi.comprar(datos);
        setComprado(p); setVuelta(null);
        avisar(`Pasaje registrado · ${p.codigo}`);
      }
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function pagar(metodo) {
    const { pasaje } = await pasajesApi.pagar(comprado.id, metodo);
    if (vuelta) setVuelta((await pasajesApi.pagar(vuelta.id, metodo)).pasaje);
    setComprado(pasaje);
    setPagando(false);
    avisar(`Pago aprobado · ${pasaje.codigo}`);
  }

  if (comprado) {
    return (
      <Pagina modulo="transandino" titulo="Pasaje registrado">
        {!esPersonal && <PasosViaje actual={comprado.estado === 'registrado' ? 1 : 2} />}
        <div className="tarjeta confirmacion entrar-arriba">
          {comprado.estado === 'pagado' && <Confeti />}
          {comprado.estado === 'pagado' && <Animacion nombre="check" className="lottie-check" etiqueta="Pago aprobado" />}
          <p className="codigo-grande">{comprado.codigo}</p>
          <p><strong>{comprado.origen} → {comprado.destino}</strong> · asiento {comprado.asiento} ({comprado.tipo_asiento})</p>
          <p>Sale {fechaHora(comprado.fecha_salida)} · llega {fechaHora(comprado.hora_llegada)}</p>
          <p>{vuelta ? 'Ida' : 'Total'} {soles(comprado.precio)}{Number(comprado.descuento) > 0 && <span className="ahorro"> · ahorraste {soles(comprado.descuento)}</span>} · <Estado valor={comprado.estado} /></p>
          {vuelta && (
            <div className="tramo-vuelta">
              <p className="codigo-mediano">{vuelta.codigo}</p>
              <p><strong>Regreso {vuelta.origen} → {vuelta.destino}</strong> · asiento {vuelta.asiento} · sale {fechaHora(vuelta.fecha_salida)}</p>
              <p>Vuelta {soles(vuelta.precio)} · <strong>Total {soles(Number(comprado.precio) + Number(vuelta.precio))}</strong> · <Estado valor={vuelta.estado} /></p>
            </div>
          )}
          <div className="acciones">
            {comprado.estado === 'registrado' && <button type="button" className="btn btn-ta" onClick={() => setPagando(true)}>Pagar ahora</button>}
            {comprado.estado === 'pagado' && <Link className="btn btn-borde" to={`/app/comprobante/pasaje/${comprado.id}`}>Ver comprobante</Link>}
            {!esPersonal && (
              <Link className="btn btn-aero" to={`/app/aeropuerto/reservar?pasaje=${comprado.id}`}>Reservar estacionamiento</Link>
            )}
            <Link className="btn btn-borde" to={esPersonal ? '/app/transandino/panel' : '/app/transandino/mis-pasajes'}>{esPersonal ? 'Ir al panel' : 'Ver mis pasajes'}</Link>
            <button type="button" className="btn btn-borde" onClick={() => { setComprado(null); setVuelta(null); setViaje({ ...viaje, asiento: null, ida_vuelta: false, cupon: '' }); }}>Comprar otro</button>
          </div>
          {!esPersonal && <p className="nota">¿Dejas tu auto en el aeropuerto del Cusco? Resérvalo hasta la hora en que llega este bus: se calcula solo.</p>}
        </div>
        <DialogoPago abierto={pagando} concepto={vuelta ? `Pasajes ${comprado.codigo} y ${vuelta.codigo}` : `Pasaje ${comprado.codigo}`}
          monto={vuelta ? Number(comprado.precio) + Number(vuelta.precio) : comprado.precio} permitirEfectivo={esPersonal}
          onPagar={pagar} onCerrar={() => setPagando(false)} />
      </Pagina>
    );
  }

  return (
    <Pagina modulo="transandino" titulo={esPersonal ? 'Venta presencial' : 'Comprar pasaje'}
      intro={esPersonal ? 'Vende un pasaje en ventanilla a un cliente registrado.' : 'Elige tu ruta, la fecha y tu asiento.'}>
      {!esPersonal && <PasosViaje actual={0} />}
      <div className="compra-con-carrusel">
      <form className="tarjeta formulario" onSubmit={comprar}>
        {esPersonal && (
          <label>Correo del cliente
            <input type="email" value={correoCliente} onChange={(e) => setCorreoCliente(e.target.value)} required placeholder="cliente1@correo.com" />
          </label>
        )}
        <FormViaje viaje={viaje} setViaje={setViaje} permitirIdaVuelta={!esPersonal} />
        {error && <p className="error-campo" role="alert">{error}</p>}
        <button className="btn btn-ta" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar pasaje'}</button>
      </form>
      <CarruselDestinos idRuta={viaje.id_ruta} quieto={Boolean(viaje.asiento)}
        onElegirRuta={(id) => setViaje((v) => ({ ...v, id_ruta: String(id), asiento: null }))} />
      </div>
    </Pagina>
  );
}

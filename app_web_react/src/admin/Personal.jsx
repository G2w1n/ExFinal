// src/admin/Personal.jsx
// Cada administrador maneja el personal de SU app: crear cuentas, cambiar el rol y desactivar
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { adminApi } from '../api/servicios.api.js';
import { mensajeDeError } from '../api/client.js';
import { Avatar } from '../components/Avatar.jsx';
import { Carga } from '../components/Carga.jsx';
import { Pagina } from '../components/Pagina.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAvisos } from '../context/AvisosContext.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { MODULOS } from '../utils/menu.js';

export function Personal() {
  const { usuario, tiene } = useAuth();
  const avisar = useAvisos();
  const misModulos = ['transandino', 'aeropuerto'].filter((m) => tiene(m, 'administrador'));
  const { datos, error, cargando, recargar } = useCarga(() => adminApi.personal());
  const [form, setForm] = useState(null);
  const [creado, setCreado] = useState(null);

  async function crear(e) {
    e.preventDefault();
    try {
      const r = await adminApi.crearEmpleado(form);
      setCreado(r); setForm(null);
      avisar(`Cuenta de ${r.nombre} creada.`);
      recargar({ silencioso: true });
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }
  async function cambiar(p, cambios, texto) {
    try {
      await adminApi.actualizarPersona(p.id, cambios);
      avisar(texto);
      recargar({ silencioso: true });
    } catch (err) { avisar(mensajeDeError(err), 'error'); }
  }

  return (
    <Pagina modulo="admin" titulo="Personal" intro="Crea cuentas para tu equipo, cambia su rol en tu app o desactívalas. La contraseña temporal se muestra una sola vez."
      acciones={<button type="button" className="btn" onClick={() => setForm(form ? null : { nombre: '', correo: '', modulo: misModulos[0], rol: 'empleado' })}>{form ? 'Cerrar' : '+ Nueva cuenta'}</button>}>
      <AnimatePresence>
        {form && (
          <motion.form className="tarjeta formulario fila-form" onSubmit={crear} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <label>Nombre<input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required minLength={2} /></label>
            <label>Correo<input type="email" value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} required /></label>
            <label>App<select value={form.modulo} onChange={(e) => setForm({ ...form, modulo: e.target.value })}>{misModulos.map((m) => <option key={m} value={m}>{MODULOS[m].nombre}</option>)}</select></label>
            <label>Rol<select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}><option value="empleado">Empleado</option><option value="administrador">Administrador</option></select></label>
            <button className="btn" type="submit">Crear cuenta</button>
          </motion.form>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {creado && (
          <motion.div className="tarjeta clave-temporal" role="status" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p>Entrégale estos datos a <strong>{creado.nombre}</strong>; la contraseña no se volverá a mostrar:</p>
            <p className="codigo-mediano">{creado.correo} · {creado.clave_temporal}</p>
            <button type="button" className="btn-fila" onClick={() => setCreado(null)}>Listo</button>
          </motion.div>
        )}
      </AnimatePresence>
      <Carga cargando={cargando} error={error} reintentar={recargar}>
        <ul className="lista-personal">
          {datos?.map((p, i) => (
            <motion.li key={p.id} className={`tarjeta persona ${p.activo ? '' : 'inactiva'}`} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Avatar id={p.id} nombre={p.nombre} tamano={44} />
              <div className="persona-datos">
                <strong>{p.nombre}{p.id === usuario.id && ' (tú)'}</strong>
                <span>{p.correo}</span>
                {!p.activo && <span className="chip chip-reembolso">Desactivada</span>}
              </div>
              {misModulos.map((m) => (
                <label key={m} className="persona-rol">{MODULOS[m].nombre}
                  <select value={p.roles[m] ?? 'cliente'} disabled={p.id === usuario.id}
                    onChange={(e) => cambiar(p, { modulo: m, rol: e.target.value }, `${p.nombre} ahora es ${e.target.value} en ${MODULOS[m].nombre}.`)}>
                    <option value="cliente">Cliente</option><option value="empleado">Empleado</option><option value="administrador">Administrador</option>
                  </select>
                </label>
              ))}
              {p.id !== usuario.id && (
                <button type="button" className={`btn ${p.activo ? 'btn-peligro' : 'btn-borde'}`}
                  onClick={() => cambiar(p, { activo: !p.activo }, p.activo ? `${p.nombre} ya no puede iniciar sesión.` : `${p.nombre} puede volver a iniciar sesión.`)}>
                  {p.activo ? 'Desactivar' : 'Activar'}
                </button>
              )}
            </motion.li>
          ))}
        </ul>
      </Carga>
    </Pagina>
  );
}

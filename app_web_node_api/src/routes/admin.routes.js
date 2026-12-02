// src/routes/admin.routes.js
// /api/admin/…: panel del personal y herramientas de los administradores (permisos por app)
import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import { auth } from '../middlewares/auth.js';
import { requirePersonal, requireRol } from '../middlewares/requireRol.js';
import { AppError } from '../utils/AppError.js';
import { modulosAdmin } from '../services/admin.service.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const adminTA = requireRol('transandino', 'administrador');
const personalTA = requireRol('transandino', 'administrador', 'empleado');
const algunAdmin = (req, _res, next) => (modulosAdmin(req.usuario).length ? next() : next(new AppError(403, 'Esta opción es solo para administradores.')));

const r = Router();
r.use(auth, requirePersonal);
r.get('/resumen', h(c.resumen));
r.get('/rutas', adminTA, h(c.rutas));
r.post('/rutas', adminTA, h(c.crearRuta));
r.put('/rutas/:id', adminTA, h(c.actualizarRuta));
r.get('/personal', algunAdmin, h(c.personal));
r.post('/personal', algunAdmin, h(c.crearEmpleado));
r.patch('/personal/:id', algunAdmin, h(c.actualizarPersona));
r.get('/ocupacion', personalTA, h(c.ocupacion));
r.get('/reportes/ventas', h(c.ventas));
r.get('/bitacora', algunAdmin, h(c.bitacora));
r.get('/resenas', h(c.resenas));
r.get('/negocio', h(c.negocio));
r.get('/campanas', algunAdmin, h(c.campanas));
r.post('/campanas', algunAdmin, h(c.crearCampana));
export default r;

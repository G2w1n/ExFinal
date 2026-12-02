// src/routes/cliente.routes.js
// /api/mi/…: la cuenta del cliente · /api/cupones/:codigo: validar un cupón · /api/resenas: las de la portada (público)
import { Router } from 'express';
import * as c from '../controllers/cliente.controller.js';
import { auth, authOpcional } from '../middlewares/auth.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

export const miRoutes = Router();
miRoutes.use(auth);
miRoutes.get('/puntos', h(c.puntos));
miRoutes.post('/canjes', h(c.canjear));
miRoutes.get('/gastos', h(c.gastos));
miRoutes.get('/cupones', h(c.cupones));
miRoutes.post('/resenas', h(c.resenar));

export const publicoRoutes = Router();
publicoRoutes.get('/cupones/:codigo', authOpcional, h(c.validarCupon));
publicoRoutes.get('/resenas', h(c.resenasDestacadas));

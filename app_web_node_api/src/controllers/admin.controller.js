// src/controllers/admin.controller.js
import * as s from '../services/admin.service.js';
import { idParam } from '../utils/validaciones.js';

export const resumen = async (req, res) => res.json(await s.resumen(req.usuario));
export const rutas = async (_req, res) => res.json(await s.rutas());
export const crearRuta = async (req, res) => res.status(201).json(await s.crearRuta(req.body ?? {}));
export const actualizarRuta = async (req, res) => res.json(await s.actualizarRuta(idParam(req.params.id), req.body ?? {}));
export const personal = async (req, res) => res.json(await s.personal(req.usuario));
export const crearEmpleado = async (req, res) => res.status(201).json(await s.crearEmpleado(req.usuario, req.body ?? {}));
export const actualizarPersona = async (req, res) => res.json(await s.actualizarPersona(req.usuario, idParam(req.params.id), req.body ?? {}));
export const ocupacion = async (req, res) => res.json(await s.ocupacion(req.query));
export const ventas = async (req, res) => res.json(await s.ventas(req.usuario, req.query));
export const bitacora = async (req, res) => res.json(await s.bitacora(req.usuario, req.query));
export const resenas = async (_req, res) => res.json(await s.resenas());
export const negocio = async (_req, res) => res.json(await s.negocio());
export const campanas = async (_req, res) => res.json(await s.campanas());
export const crearCampana = async (req, res) => res.status(201).json(await s.crearCampana(req.usuario, req.body ?? {}));

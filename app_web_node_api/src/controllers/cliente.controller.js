// src/controllers/cliente.controller.js
import * as s from '../services/cliente.service.js';
import { consultar } from '../services/cupones.service.js';

export const puntos = async (req, res) => res.json(await s.puntos(req.usuario));
export const canjear = async (req, res) => res.status(201).json(await s.canjear(req.usuario));
export const gastos = async (req, res) => res.json(await s.gastos(req.usuario));
export const cupones = async (req, res) => res.json(await s.cupones(req.usuario));
export const resenar = async (req, res) => res.status(201).json(await s.resenar(req.usuario, req.body ?? {}));
export const validarCupon = async (req, res) => res.json(await consultar(req.usuario, req.params.codigo));
export const resenasDestacadas = async (_req, res) => res.json(await s.resenasDestacadas());

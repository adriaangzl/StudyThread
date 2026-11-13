const express = require('express');
const mongoose = require('mongoose');
const Sesion = require('../models/sesion');
const proteger = require('../middleware/proteger');

const router = express.Router();
router.use(proteger); // todas las rutas de sesiones exigen token

const enviarError = (res, estado, codigo, mensaje) =>
  res.status(estado).json({ error: { codigo, mensaje } });

// Busca una sesión que pertenezca al usuario autenticado
const buscarSesion = (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Sesion.findOne({ _id: req.params.id, usuario: req.usuario._id });
};

// Crear sesión con objetivo y, opcionalmente, pasos (RF-01, RF-02)
router.post('/', async (req, res) => {
  try {
    const { objetivo, pasos } = req.body;
    if (typeof objetivo !== 'string' || !objetivo.trim()) {
      return enviarError(res, 400, 'OBJETIVO_OBLIGATORIO', 'El objetivo es obligatorio');
    }
    const lista = Array.isArray(pasos)
      ? pasos.filter((p) => typeof p === 'string' && p.trim()).map((p) => ({ texto: p }))
      : [];
    const sesion = await Sesion.create({
      usuario: req.usuario._id,
      objetivo,
      pasos: lista,
      ajustes: {
        planDistraccion: req.usuario.ajustes.planDistraccion,
        intervaloComprobacion: req.usuario.ajustes.intervaloComprobacion,
      },
    });
    res.status(201).json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Ver objetivo, pasos y avance (RF-03)
router.get('/:id', async (req, res) => {
  try {
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    res.json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Añadir un paso (RF-02)
router.post('/:id/pasos', async (req, res) => {
  try {
    const { texto } = req.body;
    if (typeof texto !== 'string' || !texto.trim()) {
      return enviarError(res, 400, 'PASO_VACIO', 'El paso no puede estar vacío');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    sesion.pasos.push({ texto });
    await sesion.save();
    res.status(201).json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Marcar o desmarcar un paso como completado (RF-03)
router.put('/:id/pasos/:pasoId', async (req, res) => {
  try {
    const { completado } = req.body;
    if (typeof completado !== 'boolean') {
      return enviarError(res, 400, 'DATO_INVALIDO', 'El campo completado debe ser verdadero o falso');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    const paso = sesion.pasos.id(req.params.pasoId);
    if (!paso) return enviarError(res, 404, 'PASO_NO_ENCONTRADO', 'El paso no existe');
    paso.completado = completado;
    await sesion.save();
    res.json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

module.exports = router;
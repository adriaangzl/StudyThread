const express = require('express');
const mongoose = require('mongoose');
const Sesion = require('../models/Sesion');
const proteger = require('../middleware/proteger');
const { TIPOS, elegirEstrategia } = require('../estrategias');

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
// Listar las sesiones del usuario, de la más reciente a la más antigua
router.get('/', async (req, res) => {
  try {
    const sesiones = await Sesion.find({ usuario: req.usuario._id }).sort({ createdAt: -1 }).limit(50);
    res.json(sesiones);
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

// Pedir ayuda: registrar una dificultad y proponer una estrategia (RF-05, RF-07)
router.post('/:id/dificultades', async (req, res) => {
  try {
    const { tipo } = req.body;
    if (!TIPOS.includes(tipo)) {
      return enviarError(res, 400, 'TIPO_INVALIDO', 'Tipo de dificultad no válido');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');

    const actual = sesion.pasos.find((p) => !p.completado);
    const textoPaso = actual ? actual.texto : sesion.objetivo;
    const delTipo = sesion.dificultades.filter((d) => d.tipo === tipo);
    const usadas = delTipo.map((d) => d.estrategia && d.estrategia.id).filter(Boolean);
    const estrategia = elegirEstrategia(tipo, usadas, textoPaso, delTipo.length + 1);

    if (!estrategia) {
      return res.status(200).json({ agotadas: true, sugerirParar: true });
    }
    sesion.dificultades.push({ tipo, estrategia, pasoId: actual ? actual._id : null });
    await sesion.save();
    const d = sesion.dificultades[sesion.dificultades.length - 1];
    res.status(201).json({ ...d.toObject(), sugerirParar: sesion.dificultades.length >= 4 });
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Guardar lo que escribe el estudiante en una dificultad
router.put('/:id/dificultades/:difId', async (req, res) => {
  try {
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    const dif = sesion.dificultades.id(req.params.difId);
    if (!dif) return enviarError(res, 404, 'DIFICULTAD_NO_ENCONTRADA', 'La dificultad no existe');
    dif.nota = String(req.body.nota || '').slice(0, 500);
    await sesion.save();
    res.json(dif);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

module.exports = router;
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
    const { objetivo, pasos, planDistraccion } = req.body || {};
    if (typeof objetivo !== 'string' || !objetivo.trim()) {
      return enviarError(res, 400, 'OBJETIVO_OBLIGATORIO', 'El objetivo es obligatorio');
    }
    const lista = Array.isArray(pasos)
      ? pasos.filter((p) => typeof p === 'string' && p.trim()).map((p) => ({ texto: p }))
      : [];
    // El plan de esta sesión sale del formulario; si no llega, el de los ajustes del usuario (RF-06)
    const plan =
      typeof planDistraccion === 'string'
        ? planDistraccion.trim().slice(0, 200)
        : req.usuario.ajustes.planDistraccion;
    const sesion = await Sesion.create({
      usuario: req.usuario._id,
      objetivo,
      pasos: lista,
      ajustes: {
        planDistraccion: plan,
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

// Pedir ayuda: registrar una dificultad y proponer una estrategia (RF-05, RF-06, RF-07)
router.post('/:id/dificultades', async (req, res) => {
  try {
    const { tipo } = req.body || {};
    if (!TIPOS.includes(tipo)) {
      return enviarError(res, 400, 'TIPO_INVALIDO', 'Tipo de dificultad no válido');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');

    const actual = sesion.pasos.find((p) => !p.completado);
    const textoPaso = actual ? actual.texto : sesion.objetivo;
    const delTipo = sesion.dificultades.filter((d) => d.tipo === tipo);
    const usadas = delTipo.map((d) => d.estrategia && d.estrategia.id).filter(Boolean);

    // Ante una distracción, lo primero es el plan que el propio estudiante decidió (RF-06).
    // Solo se muestra la primera vez de cada sesión.
    const plan = String((sesion.ajustes && sesion.ajustes.planDistraccion) || '').trim();
    let estrategia;
    if (tipo === 'distraccion' && plan && !usadas.includes('plan')) {
      estrategia = { id: 'plan', nivel: 0, titulo: 'Lo que decidiste hacer', accion: 'plan', texto: plan };
    } else {
      // El plan no cuenta para escalar la intensidad de las estrategias del catálogo
      const veces = delTipo.filter((d) => !(d.estrategia && d.estrategia.id === 'plan')).length;
      estrategia = elegirEstrategia(tipo, usadas, textoPaso, veces + 1);
    }

    if (!estrategia) {
      return res.status(200).json({ agotadas: true, sugerirParar: true });
    }
    sesion.dificultades.push({ tipo, estrategia, pasoId: actual ? actual._id : null });
    await sesion.save();
    const d = sesion.dificultades[sesion.dificultades.length - 1];
    res.status(201).json({ ...d.toObject(), sugerirParar: sesion.dificultades.length >= 4 });
  } catch (e) {
    console.error(e);
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Guardar lo que escribe el estudiante en una dificultad
const VALORACIONES = ['ayudo', 'no-ayudo', 'interrumpio'];
router.put('/:id/dificultades/:difId', async (req, res) => {
  try {
    const { nota, valoracion } = req.body || {};
    if (valoracion !== undefined && !VALORACIONES.includes(valoracion)) {
      return enviarError(res, 400, 'VALORACION_INVALIDA', 'Valoración no válida');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    const dif = sesion.dificultades.id(req.params.difId);
    if (!dif) return enviarError(res, 404, 'DIFICULTAD_NO_ENCONTRADA', 'La dificultad no existe');
    if (typeof nota === 'string') dif.nota = nota.slice(0, 500);
    if (valoracion !== undefined) dif.valoracion = valoracion;
    await sesion.save();
    res.json(dif);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

const ESTADOS = ['en curso', 'terminada', 'interrumpida'];

// Cambiar el estado: terminar, interrumpir (con nota para volver) o reanudar
router.put('/:id/estado', async (req, res) => {
  try {
    const { estado, motivo, nota } = req.body || {};
    if (!ESTADOS.includes(estado)) {
      return enviarError(res, 400, 'ESTADO_INVALIDO', 'Estado no válido');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');
    if (sesion.estado === 'terminada') {
      return enviarError(res, 409, 'SESION_CERRADA', 'La sesión ya está terminada');
    }
    if (estado === 'terminada' && (sesion.pasos.length === 0 || sesion.pasos.some((p) => !p.completado))) {
      return enviarError(res, 400, 'PASOS_PENDIENTES', 'Quedan pasos sin completar');
    }
    sesion.estado = estado;
    sesion.motivoCierre = estado === 'en curso' ? '' : String(motivo || '').slice(0, 100);
    sesion.cerradaEn = estado === 'en curso' ? null : new Date();
    if (estado === 'interrumpida' && nota) {
      sesion.nota = {
        donde: String(nota.donde || '').slice(0, 200),
        alVolver: String(nota.alVolver || '').slice(0, 200),
      };
    }
    await sesion.save();
    res.json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

// Dividir el paso actual en partes más pequeñas (lo sustituye)
router.post('/:id/pasos/dividir', async (req, res) => {
  try {
    const { partes } = req.body || {};
    const textos = Array.isArray(partes)
      ? partes.filter((p) => typeof p === 'string' && p.trim()).map((p) => p.trim().slice(0, 200))
      : [];
    if (textos.length < 1) {
      return enviarError(res, 400, 'PARTES_VACIAS', 'Escribe al menos una parte');
    }
    const sesion = await buscarSesion(req);
    if (!sesion) return enviarError(res, 404, 'SESION_NO_ENCONTRADA', 'La sesión no existe');

    const idx = sesion.pasos.findIndex((p) => !p.completado);
    if (idx < 0) return enviarError(res, 400, 'SIN_PASO_ACTUAL', 'No hay un paso pendiente que dividir');

    const viejoId = String(sesion.pasos[idx]._id);
    sesion.pasos.splice(idx, 1, ...textos.map((texto) => ({ texto })));
    // Las dificultades que apuntaban al paso sustituido pasan a la primera parte
    sesion.dificultades.forEach((d) => {
      if (String(d.pasoId) === viejoId) d.pasoId = sesion.pasos[idx]._id;
    });
    await sesion.save();
    res.json(sesion);
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});
module.exports = router;
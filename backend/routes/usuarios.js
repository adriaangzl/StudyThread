const express = require('express');
const proteger = require('../middleware/proteger');

const router = express.Router();

router.get('/me', proteger, (req, res) => {
  res.json(req.usuario.toPublicJSON());
});
// Guardar los ajustes del usuario
router.put('/me/ajustes', proteger, async (req, res) => {
  try {
    const { planDistraccion, intervaloComprobacion } = req.body || {};

    if (planDistraccion !== undefined) {
      if (typeof planDistraccion !== 'string' || planDistraccion.trim().length > 200) {
        return res.status(400).json({ error: { codigo: 'PLAN_INVALIDO', mensaje: 'El plan debe ser un texto de hasta 200 caracteres' } });
      }
      req.usuario.ajustes.planDistraccion = planDistraccion.trim();
    }

    if (intervaloComprobacion !== undefined) {
      const n = Number(intervaloComprobacion);
      // 0 = no comprobar; 0,5 (30 segundos) permite probar el aviso
      if ((!Number.isInteger(n) && n !== 0.5) || n < 0 || n > 120) {
        return res.status(400).json({ error: { codigo: 'INTERVALO_INVALIDO', mensaje: 'El intervalo debe ser 0,5 o un número entero de minutos entre 0 y 120' } });
      }
      req.usuario.ajustes.intervaloComprobacion = n;
    }

    await req.usuario.save();
    res.json({ ajustes: req.usuario.ajustes });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: { codigo: 'ERROR_SERVIDOR', mensaje: 'Error en el servidor' } });
  }
});

module.exports = router;
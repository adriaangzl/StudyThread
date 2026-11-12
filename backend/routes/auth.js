const express = require('express');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/usuario');

const router = express.Router();

const enviarError = (res, estado, codigo, mensaje) =>
  res.status(estado).json({ error: { codigo, mensaje } });

const firmarToken = (usuario) =>
  jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '1d',
  });

router.post('/registro', async (req, res) => {
  try {
    const { correo, contrasena } = req.body;
    if (typeof correo !== 'string' || typeof contrasena !== 'string' || !correo || !contrasena) {
      return enviarError(res, 400, 'DATOS_INCOMPLETOS', 'Correo y contraseña son obligatorios');
    }
    if (contrasena.length < 6) {
      return enviarError(res, 400, 'CONTRASENA_CORTA', 'La contraseña debe tener al menos 6 caracteres');
    }
    if (await Usuario.findOne({ correo })) {
      return enviarError(res, 409, 'CORREO_EXISTENTE', 'Ya existe una cuenta con ese correo');
    }
    const usuario = await Usuario.create({ correo, contrasena });
    res.status(201).json({ token: firmarToken(usuario), usuario: usuario.toPublicJSON() });
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

router.post('/login', async (req, res) => {
  try {
    const { correo, contrasena } = req.body;
    if (typeof correo !== 'string' || typeof contrasena !== 'string') {
      return enviarError(res, 400, 'DATOS_INCOMPLETOS', 'Correo y contraseña son obligatorios');
    }
    const usuario = await Usuario.findOne({ correo });
    if (!usuario || !(await usuario.comprobarContrasena(contrasena))) {
      return enviarError(res, 401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos');
    }
    res.json({ token: firmarToken(usuario), usuario: usuario.toPublicJSON() });
  } catch (e) {
    enviarError(res, 500, 'ERROR_SERVIDOR', 'Error en el servidor');
  }
});

module.exports = router;
const jwt = require('jsonwebtoken');
const Usuario = require('../models/usuario');

module.exports = async function proteger(req, res, next) {
  const cabecera = req.headers.authorization || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: { codigo: 'NO_AUTENTICADO', mensaje: 'Falta el token' } });
  }
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await Usuario.findById(id);
    if (!usuario) throw new Error('Usuario inexistente');
    req.usuario = usuario;
    next();
  } catch (e) {
    res.status(401).json({ error: { codigo: 'TOKEN_INVALIDO', mensaje: 'Token no válido o caducado' } });
  }
};
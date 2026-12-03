const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const usuarioSchema = new mongoose.Schema(
  {
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    contrasena: { type: String, required: true, minlength: 6 },
    ajustes: {
      planDistraccion: { type: String, default: '' },
      intervaloComprobacion: { type: Number, default: 20 },
    },
  },
  { timestamps: true }
);

// Antes de guardar, cifra la contraseña si es nueva o ha cambiado
usuarioSchema.pre('save', async function () {
  if (!this.isModified('contrasena')) return;
  this.contrasena = await bcrypt.hash(this.contrasena, 10);
});

usuarioSchema.methods.comprobarContrasena = function (contrasena) {
  return bcrypt.compare(contrasena, this.contrasena);
};

// Devuelve los datos del usuario sin la contraseña
usuarioSchema.methods.toPublicJSON = function () {
  return { id: this._id, correo: this.correo, ajustes: this.ajustes };
};

module.exports = mongoose.model('Usuario', usuarioSchema);
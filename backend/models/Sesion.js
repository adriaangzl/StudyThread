const mongoose = require('mongoose');

const pasoSchema = new mongoose.Schema({
  texto: { type: String, required: true, trim: true },
  completado: { type: Boolean, default: false },
});

const sesionSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    objetivo: { type: String, required: true, trim: true },
    estado: { type: String, enum: ['en curso', 'terminada', 'interrumpida'], default: 'en curso' },
    // Copia de los ajustes del usuario en el momento de crear la sesión
    ajustes: {
      planDistraccion: { type: String, default: '' },
      intervaloComprobacion: { type: Number, default: 25 },
    },
    pasos: [pasoSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sesion', sesionSchema);
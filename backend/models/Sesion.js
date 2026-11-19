const mongoose = require('mongoose');

const dificultadSchema = new mongoose.Schema({
  tipo: { type: String, required: true },
  estrategia: { type: mongoose.Schema.Types.Mixed },
  nota: { type: String, default: '' },
  valoracion: { type: String, enum: ['', 'ayudo', 'no-ayudo', 'interrumpio'], default: '' },
  pasoId: { type: mongoose.Schema.Types.ObjectId, default: null }
}, { timestamps: true });

const pasoSchema = new mongoose.Schema({
  texto: { type: String, required: true, trim: true },
  completado: { type: Boolean, default: false },
  
});

const sesionSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    objetivo: { type: String, required: true, trim: true },
    estado: { type: String, enum: ['en curso', 'terminada', 'interrumpida'], default: 'en curso' },
    motivoCierre: { type: String, default: '' },
    cerradaEn: { type: Date, default: null },
    nota: {
      donde: { type: String, default: '' },
      alVolver: { type: String, default: '' },
    },
    
    ajustes: {
      planDistraccion: { type: String, default: '' },
      intervaloComprobacion: { type: Number, default: 25 },
    },
    pasos: [pasoSchema],
    dificultades: [dificultadSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sesion', sesionSchema);
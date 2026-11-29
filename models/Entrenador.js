const mongoose = require('mongoose');

const entrenadorSchema = new mongoose.Schema({
    nombre: { type: String, required: true, trim: true },
    especialidad: { type: String, required: true, trim: true },
    turno: { type: String, enum: ['Matutino', 'Vespertino', 'Mixto'], required: true },
    telefono: { type: String, required: true },
    activo: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Entrenador', entrenadorSchema, 'entrenadores');
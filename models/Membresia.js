const mongoose = require('mongoose');

const membresiaSchema = new mongoose.Schema({
    nombre: { type: String, required: true, trim: true, unique: true },
    precio: { type: Number, required: true, min: 0 },
    duracionDias: { type: Number, required: true, min: 1 },
    beneficios: [{ type: String }],
    activa: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Membresia', membresiaSchema, 'membresias');
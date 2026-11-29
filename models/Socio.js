const mongoose = require('mongoose');

const socioSchema = new mongoose.Schema({
    nombre: { type: String, required: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    telefono: { type: String, required: true },
    estado: { type: String, enum: ['Activo', 'Vencido', 'Suspendido'], default: 'Activo' },
    membresiaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Membresia', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Socio', socioSchema, 'socios');
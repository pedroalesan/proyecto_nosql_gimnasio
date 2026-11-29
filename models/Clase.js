const mongoose = require('mongoose');

const claseSchema = new mongoose.Schema({
    nombreClase: { type: String, required: true, trim: true },
    horario: { type: String, required: true },
    cupoMaximo: { type: Number, required: true, min: 1 },
    entrenadorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Entrenador', required: true },
    sociosInscritos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Socio' }]
}, { timestamps: true });

module.exports = mongoose.model('Clase', claseSchema, 'clases');
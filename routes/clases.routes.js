const express = require('express');
const router = express.Router();
const Clase = require('../models/Clase');

// GET todas las clases con entrenador y socios inscritos poblados
router.get('/', async (req, res) => {
    try {
        const filtro = {};
        if (req.query.nombreClase) {
            filtro.nombreClase = { $regex: req.query.nombreClase, $options: 'i' };
        }
        const clases = await Clase.find(filtro)
            .populate('entrenadorId', ['nombre', 'especialidad', 'turno'])
            .populate('sociosInscritos', ['nombre', 'correo', 'estado'])
            .sort({ createdAt: -1 });
        res.status(200).json(clases);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener clases', error: error.message });
    }
});

// GET clase por ID
router.get('/:id', async (req, res) => {
    try {
        const clase = await Clase.findById(req.params.id)
            .populate('entrenadorId')
            .populate('sociosInscritos');
        if (!clase) return res.status(404).json({ mensaje: 'Clase no encontrada' });
        res.status(200).json(clase);
    } catch (error) {
        res.status(400).json({ mensaje: 'ID de clase inválido', error: error.message });
    }
});

// POST crear clase
router.post('/', async (req, res) => {
    try {
        const nuevaClase = new Clase(req.body);
        const guardada = await nuevaClase.save();
        res.status(201).json(guardada);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear la clase', error: error.message });
    }
});

// PUT actualizar clase (también permite inscribir o quitar socios en sociosInscritos)
router.put('/:id', async (req, res) => {
    try {
        const actualizada = await Clase.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!actualizada) return res.status(404).json({ mensaje: 'Clase no encontrada' });
        res.status(200).json(actualizada);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al actualizar la clase', error: error.message });
    }
});

// DELETE eliminar clase
router.delete('/:id', async (req, res) => {
    try {
        const eliminada = await Clase.findByIdAndDelete(req.params.id);
        if (!eliminada) return res.status(404).json({ mensaje: 'Clase no encontrada' });
        res.status(200).json({ mensaje: 'Clase eliminada', clase: eliminada });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar la clase', error: error.message });
    }
});

module.exports = router;
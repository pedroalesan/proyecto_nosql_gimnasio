const express = require('express');
const router = express.Router();
const Membresia = require('../models/Membresia');

// GET todas las membresías (soporta ?activa=true y ?orden=precio)
router.get('/', async (req, res) => {
    try {
        const filtro = {};
        if (req.query.activa !== undefined) {
            filtro.activa = req.query.activa === 'true';
        }
        const orden = req.query.orden === 'precio' ? { precio: 1 } : { createdAt: -1 };
        const membresias = await Membresia.find(filtro).sort(orden);
        res.status(200).json(membresias);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener membresías', error: error.message });
    }
});

// GET membresía por ID
router.get('/:id', async (req, res) => {
    try {
        const membresia = await Membresia.findById(req.params.id);
        if (!membresia) return res.status(404).json({ mensaje: 'Membresía no encontrada' });
        res.status(200).json(membresia);
    } catch (error) {
        res.status(400).json({ mensaje: 'ID de membresía inválido', error: error.message });
    }
});

// POST crear membresía
router.post('/', async (req, res) => {
    try {
        const nuevaMembresia = new Membresia(req.body);
        const guardada = await nuevaMembresia.save();
        res.status(201).json(guardada);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear la membresía', error: error.message });
    }
});

// PUT actualizar membresía
router.put('/:id', async (req, res) => {
    try {
        const actualizada = await Membresia.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!actualizada) return res.status(404).json({ mensaje: 'Membresía no encontrada' });
        res.status(200).json(actualizada);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al actualizar la membresía', error: error.message });
    }
});

// DELETE eliminar membresía
router.delete('/:id', async (req, res) => {
    try {
        const eliminada = await Membresia.findByIdAndDelete(req.params.id);
        if (!eliminada) return res.status(404).json({ mensaje: 'Membresía no encontrada' });
        res.status(200).json({ mensaje: 'Membresía eliminada', membresia: eliminada });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar la membresía', error: error.message });
    }
});

module.exports = router;
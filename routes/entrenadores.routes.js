const express = require('express');
const router = express.Router();
const Entrenador = require('../models/Entrenador');

// GET todos los entrenadores (soporta ?turno=Matutino y ?especialidad=CrossFit)
router.get('/', async (req, res) => {
    try {
        const filtro = {};
        if (req.query.turno) filtro.turno = req.query.turno;
        if (req.query.especialidad) {
            filtro.especialidad = { $regex: req.query.especialidad, $options: 'i' };
        }
        const entrenadores = await Entrenador.find(filtro).sort({ nombre: 1 });
        res.status(200).json(entrenadores);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener entrenadores', error: error.message });
    }
});

// GET entrenador por ID
router.get('/:id', async (req, res) => {
    try {
        const entrenador = await Entrenador.findById(req.params.id);
        if (!entrenador) return res.status(404).json({ mensaje: 'Entrenador no encontrado' });
        res.status(200).json(entrenador);
    } catch (error) {
        res.status(400).json({ mensaje: 'ID de entrenador inválido', error: error.message });
    }
});

// POST crear entrenador
router.post('/', async (req, res) => {
    try {
        const nuevoEntrenador = new Entrenador(req.body);
        const guardado = await nuevoEntrenador.save();
        res.status(201).json(guardado);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al registrar entrenador', error: error.message });
    }
});

// PUT actualizar entrenador
router.put('/:id', async (req, res) => {
    try {
        const actualizado = await Entrenador.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!actualizado) return res.status(404).json({ mensaje: 'Entrenador no encontrado' });
        res.status(200).json(actualizado);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al actualizar entrenador', error: error.message });
    }
});

// DELETE eliminar entrenador
router.delete('/:id', async (req, res) => {
    try {
        const eliminado = await Entrenador.findByIdAndDelete(req.params.id);
        if (!eliminado) return res.status(404).json({ mensaje: 'Entrenador no encontrado' });
        res.status(200).json({ mensaje: 'Entrenador eliminado', entrenador: eliminado });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar entrenador', error: error.message });
    }
});

module.exports = router;
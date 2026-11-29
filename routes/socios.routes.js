const express = require('express');
const router = express.Router();
const Socio = require('../models/Socio');

// GET todos los socios con datos de su membresía (soporta ?estado=Activo y ?nombre=juan)
router.get('/', async (req, res) => {
    try {
        const filtro = {};
        if (req.query.estado) filtro.estado = req.query.estado;
        if (req.query.nombre) filtro.nombre = { $regex: req.query.nombre, $options: 'i' };

        const socios = await Socio.find(filtro)
            .populate('membresiaId', ['nombre', 'precio', 'duracionDias'])
            .sort({ createdAt: -1 });
        res.status(200).json(socios);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener socios', error: error.message });
    }
});

// GET socio por ID
router.get('/:id', async (req, res) => {
    try {
        const socio = await Socio.findById(req.params.id).populate('membresiaId');
        if (!socio) return res.status(404).json({ mensaje: 'Socio no encontrado' });
        res.status(200).json(socio);
    } catch (error) {
        res.status(400).json({ mensaje: 'ID de socio inválido', error: error.message });
    }
});

// POST registrar socio
router.post('/', async (req, res) => {
    try {
        const nuevoSocio = new Socio(req.body);
        const guardado = await nuevoSocio.save();
        res.status(201).json(guardado);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al registrar socio', error: error.message });
    }
});

// PUT actualizar socio
router.put('/:id', async (req, res) => {
    try {
        const actualizado = await Socio.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!actualizado) return res.status(404).json({ mensaje: 'Socio no encontrado' });
        res.status(200).json(actualizado);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al actualizar socio', error: error.message });
    }
});

// DELETE eliminar socio
router.delete('/:id', async (req, res) => {
    try {
        const eliminado = await Socio.findByIdAndDelete(req.params.id);
        if (!eliminado) return res.status(404).json({ mensaje: 'Socio no encontrado' });
        res.status(200).json({ mensaje: 'Socio eliminado', socio: eliminado });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar socio', error: error.message });
    }
});

module.exports = router;
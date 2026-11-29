require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const path = require('path');
const conectarDB = require('./config/db');

const app = express();

// Conectar a MongoDB Atlas
conectarDB();

// Middlewares
app.use(morgan('dev'));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'src')));

// Rutas de la API REST
app.use('/api/membresias', require('./routes/membresias.routes'));
app.use('/api/socios', require('./routes/socios.routes'));
app.use('/api/entrenadores', require('./routes/entrenadores.routes'));
app.use('/api/clases', require('./routes/clases.routes'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor del Gimnasio corriendo en http://localhost:${PORT}`);
});
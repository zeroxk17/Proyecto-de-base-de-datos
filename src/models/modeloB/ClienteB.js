const mongoose = require('mongoose');
const { connB } = require('../../db');

const clienteBSchema = new mongoose.Schema({
  nombre: {
    nombre: { type: String, required: true },
    apellido_paterno: { type: String, required: true },
    apellido_materno: { type: String, required: true }
  },
  email: { type: String, required: true, unique: true },
  'contraseña': { type: String, required: true },
  url_foto: { type: String }
}, {
  collection: 'Cliente',
  timestamps: true
});

module.exports = connB.model('ClienteB', clienteBSchema);

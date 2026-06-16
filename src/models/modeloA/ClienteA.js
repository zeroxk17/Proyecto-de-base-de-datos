const mongoose = require('mongoose');
const { connA } = require('../../db');

const clienteASchema = new mongoose.Schema({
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

module.exports = connA.model('ClienteA', clienteASchema);

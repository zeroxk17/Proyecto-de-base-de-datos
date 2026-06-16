const mongoose = require('mongoose');
const { connB } = require('../../db');

const inventarioBSchema = new mongoose.Schema({
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoB', required: true },
  id_ticket: { type: String, required: true },
  tipo_ticket: { type: String, required: true },
  disponibles: { type: Number, required: true },
  vendidos: { type: Number, default: 0 },
  restantes: { type: Number, required: true }
}, {
  collection: 'Inventario',
  timestamps: true
});

module.exports = connB.model('InventarioB', inventarioBSchema);

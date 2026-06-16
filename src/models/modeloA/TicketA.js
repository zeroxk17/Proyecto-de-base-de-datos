const mongoose = require('mongoose');
const { connA } = require('../../db');

const ticketASchema = new mongoose.Schema({
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoA', required: true },
  tipo_ticket: { type: String, required: true },
  precio: { type: Number, required: true },
  disponibles: { type: Number, required: true },
  vendidos: { type: Number, default: 0 },
  restantes: { type: Number, required: true }
}, {
  collection: 'Ticket',
  timestamps: true
});

module.exports = connA.model('TicketA', ticketASchema);

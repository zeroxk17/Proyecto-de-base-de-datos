const mongoose = require('mongoose');
const { connA } = require('../../db');

const itemPedidoASchema = new mongoose.Schema({
  ticket_id: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketA', required: true },
  tipo_ticket: { type: String, required: true },
  cantidad: { type: Number, required: true },
  precio_unitario: { type: Number, required: true },
  subtotal: { type: Number, required: true }
}, { _id: false });

const pagoASchema = new mongoose.Schema({
  metodo: { type: String, required: true },
  estado: { type: String, required: true },
  total: { type: Number, required: true },
  nota: { type: String },
  fecha_pago: { type: Date }
}, { _id: false });

const ordenASchema = new mongoose.Schema({
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoA', required: true },
  cliente_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ClienteA', required: true },
  titulo: { type: String, required: true },
  fecha_pedido: { type: Date, required: true, default: Date.now },
  pedido: [itemPedidoASchema],
  pago: pagoASchema
}, {
  collection: 'Orden',
  timestamps: true
});

module.exports = connA.model('OrdenA', ordenASchema);

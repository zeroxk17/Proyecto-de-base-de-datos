const mongoose = require('mongoose');
const { connB } = require('../../db');

const clienteSnapshotBSchema = new mongoose.Schema({
  nombre_completo: { type: String, required: true },
  email: { type: String, required: true }
}, { _id: false });

const itemPedidoBSchema = new mongoose.Schema({
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoB', required: true },
  nombre_evento: { type: String, required: true },
  id_ticket: { type: String, required: true },
  tipo_ticket: { type: String, required: true },
  cantidad: { type: Number, required: true },
  precio_unitario: { type: Number, required: true },
  subtotal: { type: Number, required: true }
}, { _id: false });

const pagoBSchema = new mongoose.Schema({
  metodo: { type: String, required: true },
  estado: { type: String, required: true },
  total: { type: Number, required: true },
  nota: { type: String },
  fecha_pago: { type: Date }
}, { _id: false });

const ordenBSchema = new mongoose.Schema({
  cliente_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ClienteB', required: true },
  cliente_snapshot: clienteSnapshotBSchema,
  titulo: { type: String, required: true },
  fecha_pedido: { type: Date, required: true, default: Date.now },
  pedido: [itemPedidoBSchema],
  pago: pagoBSchema
}, {
  collection: 'Orden',
  timestamps: true
});

module.exports = connB.model('OrdenB', ordenBSchema);

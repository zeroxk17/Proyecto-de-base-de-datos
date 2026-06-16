const mongoose = require('mongoose');
const { connB } = require('../../db');

const fechaBSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  date_inicio: { type: Date, required: true },
  date_fin: { type: Date, required: true },
  capacidad: { type: Number, required: true },
  asistentes: { type: Number, default: 0 }
}, { _id: false });

const ticketBSchema = new mongoose.Schema({
  id_ticket: { type: String, required: true },
  tipo_ticket: { type: String, required: true },
  precio: { type: Number, required: true },
  disponibles: { type: Number, required: true },
  vendidos: { type: Number, default: 0 },
  restantes: { type: Number, required: true }
}, { _id: false });

const eventoBSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  sede: { type: String, required: true },
  direccion: { type: String, required: true },
  categoria: { type: String, required: true },
  descripcion: { type: String },
  fechas: [fechaBSchema],
  tickets: [ticketBSchema]
}, {
  collection: 'Evento',
  timestamps: true
});

module.exports = connB.model('EventoB', eventoBSchema);

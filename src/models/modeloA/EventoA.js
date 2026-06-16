const mongoose = require('mongoose');
const { connA } = require('../../db');

const fechaASchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  date_inicio: { type: Date, required: true },
  date_fin: { type: Date, required: true },
  capacidad: { type: Number, required: true },
  asistentes: { type: Number, default: 0 }
}, { _id: false });

const eventoASchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  sede: { type: String, required: true },
  direccion: { type: String, required: true },
  categoria: { type: String, required: true },
  descripcion: { type: String },
  fechas: [fechaASchema]
}, {
  collection: 'Evento',
  timestamps: true
});

module.exports = connA.model('EventoA', eventoASchema);

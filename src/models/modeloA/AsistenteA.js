const mongoose = require('mongoose');

const asistenteASchema = new mongoose.Schema({
  orden_id: { type: mongoose.Schema.Types.ObjectId, ref: 'OrdenA', required: true },
  cliente_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ClienteA', required: true },
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoA', required: true },
  id_fecha: { type: String, required: true },
  checkin: { type: Boolean, default: false },
  fecha_checkin: { type: Date }
}, {
  collection: 'asistentes_a',
  timestamps: true
});

// Recibe la conexion del cluster del Modelo A y registra el modelo en ella
module.exports = (conexion) => conexion.model('AsistenteA', asistenteASchema);

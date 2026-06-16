const mongoose = require('mongoose');

const asistenteBSchema = new mongoose.Schema({
  orden_id: { type: mongoose.Schema.Types.ObjectId, ref: 'OrdenB', required: true },
  cliente_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ClienteB', required: true },
  evento_id: { type: mongoose.Schema.Types.ObjectId, ref: 'EventoB', required: true },
  id_fecha: { type: String, required: true },
  nombre_evento: { type: String, required: true },
  nombre_fecha: { type: String, required: true },
  cliente_nombre: { type: String, required: true },
  checkin: { type: Boolean, default: false },
  fecha_checkin: { type: Date }
}, {
  collection: 'asistentes_b',
  timestamps: true
});

// Recibe la conexion del cluster del Modelo B y registra el modelo en ella
module.exports = (conexion) => conexion.model('AsistenteB', asistenteBSchema);

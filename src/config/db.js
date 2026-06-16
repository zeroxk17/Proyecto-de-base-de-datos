const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config();

// Forzamos servidores DNS publicos porque el DNS del sistema no resuelve
// correctamente los registros SRV de mongodb+srv://
dns.setServers(['8.8.8.8', '8.8.4.4']);

// Crea y abre una conexion independiente de Mongoose usando la URI indicada.
// Se usa una conexion por modelo porque cada uno vive en un cluster distinto.
async function crearConexion(uri, nombre) {
  if (!uri) {
    throw new Error(`La variable de entorno para ${nombre} no esta definida en el archivo .env`);
  }
  const conexion = mongoose.createConnection(uri);
  await conexion.asPromise();
  console.log(`Conectado a MongoDB (${nombre})`);
  return conexion;
}

// Conecta al cluster del Modelo A usando MONGO_URI_A
async function conectarModeloA() {
  return crearConexion(process.env.MONGO_URI_A, 'Modelo A');
}

// Conecta al cluster del Modelo B usando MONGO_URI_B
async function conectarModeloB() {
  return crearConexion(process.env.MONGO_URI_B, 'Modelo B');
}

// Cierra una conexion de Mongoose
async function desconectar(conexion, nombre) {
  await conexion.close();
  console.log(`Conexion a MongoDB cerrada (${nombre})`);
}

module.exports = { conectarModeloA, conectarModeloB, desconectar };

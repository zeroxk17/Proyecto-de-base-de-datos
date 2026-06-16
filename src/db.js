const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config();

dns.setServers(['8.8.8.8', '8.8.4.4']);

const BASE = process.env.MONGO_URI;

// Conexiones sin URI — no se conectan hasta que se llame conectarA() / conectarB()
const connA = mongoose.createConnection();
const connB = mongoose.createConnection();

async function conectarA() {
  if (connA.readyState === 0) {
    await connA.openUri(BASE + 'Eventos');
    console.log('Conectado a MongoDB (Modelo A — Eventos)');
  } else if (connA.readyState === 2) {
    await connA.asPromise();
  }
  return connA;
}

async function conectarB() {
  if (connB.readyState === 0) {
    await connB.openUri(BASE + 'EventosOptimizado');
    console.log('Conectado a MongoDB (Modelo B — EventosOptimizado)');
  } else if (connB.readyState === 2) {
    await connB.asPromise();
  }
  return connB;
}

module.exports = { connA, connB, conectarA, conectarB };

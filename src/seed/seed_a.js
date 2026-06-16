// Seed Modelo A — base de datos "Eventos"
// Uso: node src/seed/seed_a.js <volumen>

const fs = require('fs');
const path = require('path');
const { faker } = require('@faker-js/faker');
const { connA, conectarA } = require('../db');

const ClienteA = require('../models/modeloA/ClienteA');
const EventoA = require('../models/modeloA/EventoA');
const TicketA = require('../models/modeloA/TicketA');
const OrdenA = require('../models/modeloA/OrdenA');

const TAMANO_LOTE = 2000;
const TIPOS_TICKET = ['General', 'VIP', 'Platino'];
const CATEGORIAS = ['Concierto', 'Conferencia', 'Deportivo', 'Teatro', 'Festival'];
const METODOS_PAGO = ['tarjeta', 'paypal', 'efectivo', 'transferencia'];
const ESTADOS_PAGO = ['pagado', 'pendiente', 'cancelado'];

async function insertarEnLotes(modelo, documentos) {
  const resultados = [];
  for (let i = 0; i < documentos.length; i += TAMANO_LOTE) {
    const lote = documentos.slice(i, i + TAMANO_LOTE);
    const insertados = await modelo.insertMany(lote);
    resultados.push(...insertados);
  }
  return resultados;
}

function generarCliente(indice) {
  const [usuario, dominio] = faker.internet.email().split('@');
  return {
    nombre: {
      nombre: faker.person.firstName(),
      apellido_paterno: faker.person.lastName(),
      apellido_materno: faker.person.lastName()
    },
    email: `${usuario}.${indice}@${dominio}`,
    'contraseña': faker.internet.password(),
    url_foto: faker.image.avatar()
  };
}

function generarFechas() {
  const fechas = [];
  for (let i = 0; i < 2; i++) {
    const inicio = faker.date.future();
    const fin = new Date(inicio.getTime() + 1000 * 60 * 60 * 4);
    fechas.push({
      titulo: `Funcion ${i + 1}`,
      date_inicio: inicio,
      date_fin: fin,
      capacidad: faker.number.int({ min: 100, max: 5000 }),
      asistentes: 0
    });
  }
  return fechas;
}

function generarEvento() {
  return {
    titulo: faker.company.catchPhrase(),
    sede: faker.company.name(),
    direccion: faker.location.streetAddress(),
    categoria: faker.helpers.arrayElement(CATEGORIAS),
    descripcion: faker.lorem.paragraph(),
    fechas: generarFechas()
  };
}

function generarTicketsParaEvento(eventoId) {
  return TIPOS_TICKET.map((tipo) => {
    const disponibles = faker.number.int({ min: 100, max: 1000 });
    return {
      evento_id: eventoId,
      tipo_ticket: tipo,
      precio: faker.number.float({ min: 10, max: 500, fractionDigits: 2 }),
      disponibles,
      vendidos: 0,
      restantes: disponibles
    };
  });
}

function generarOrden(evento, ticketsDelEvento, clienteId) {
  const cantidadItems = faker.number.int({ min: 1, max: TIPOS_TICKET.length });
  const ticketsSeleccionados = faker.helpers.arrayElements(ticketsDelEvento, cantidadItems);

  const pedido = ticketsSeleccionados.map((ticket) => {
    const cantidad = faker.number.int({ min: 1, max: 5 });
    const subtotal = cantidad * ticket.precio;
    return {
      ticket_id: ticket._id,
      tipo_ticket: ticket.tipo_ticket,
      cantidad,
      precio_unitario: ticket.precio,
      subtotal
    };
  });

  const total = pedido.reduce((acc, item) => acc + item.subtotal, 0);

  return {
    evento_id: evento._id,
    cliente_id: clienteId,
    titulo: evento.titulo,
    fecha_pedido: faker.date.recent(),
    pedido,
    pago: {
      metodo: faker.helpers.arrayElement(METODOS_PAGO),
      estado: faker.helpers.arrayElement(ESTADOS_PAGO),
      total,
      nota: faker.lorem.sentence(),
      fecha_pago: faker.date.recent()
    }
  };
}

async function ejecutarSeed(volumen) {
  console.log(`\n=== Seed Modelo A | volumen: ${volumen} ===`);

  console.log('Limpiando colecciones...');
  await Promise.all([
    ClienteA.deleteMany({}),
    EventoA.deleteMany({}),
    TicketA.deleteMany({}),
    OrdenA.deleteMany({})
  ]);

  console.log(`Generando ${volumen} clientes...`);
  const clientesData = Array.from({ length: volumen }, (_, i) => generarCliente(i));
  const clientes = await insertarEnLotes(ClienteA, clientesData);

  const numEventos = Math.max(10, Math.floor(volumen / 100));
  console.log(`Generando ${numEventos} eventos...`);
  const eventosData = Array.from({ length: numEventos }, generarEvento);
  const eventos = await insertarEnLotes(EventoA, eventosData);

  console.log('Generando tickets...');
  const ticketsData = [];
  for (const evento of eventos) {
    ticketsData.push(...generarTicketsParaEvento(evento._id));
  }
  const ticketsInsertados = await insertarEnLotes(TicketA, ticketsData);

  const ticketsPorEvento = new Map();
  for (const ticket of ticketsInsertados) {
    const clave = ticket.evento_id.toString();
    if (!ticketsPorEvento.has(clave)) ticketsPorEvento.set(clave, []);
    ticketsPorEvento.get(clave).push(ticket);
  }

  console.log(`Generando ${volumen} ordenes...`);
  const ordenesData = [];
  for (let i = 0; i < volumen; i++) {
    const evento = faker.helpers.arrayElement(eventos);
    const cliente = faker.helpers.arrayElement(clientes);
    const ticketsDelEvento = ticketsPorEvento.get(evento._id.toString());
    ordenesData.push(generarOrden(evento, ticketsDelEvento, cliente._id));
  }
  const ordenes = await insertarEnLotes(OrdenA, ordenesData);

  const eventoRef = eventos[0];
  const ticketRef = ticketsPorEvento.get(eventoRef._id.toString())[0];
  const ids = {
    eventoId: eventoRef._id.toString(),
    clienteId: clientes[0]._id.toString(),
    ticketId: ticketRef._id.toString(),
    ordenId: ordenes[0]._id.toString()
  };

  const rutaIds = path.join(__dirname, 'ids_a.json');
  fs.writeFileSync(rutaIds, JSON.stringify(ids, null, 2));
  console.log(`IDs guardados en ${rutaIds}`);
  console.log(`=== Seed Modelo A completado (volumen ${volumen}) ===`);
}

async function main() {
  const volumen = parseInt(process.argv[2], 10);
  if (!volumen || volumen <= 0) {
    throw new Error('Uso: node src/seed/seed_a.js <volumen>');
  }

  await conectarA();
  try {
    await ejecutarSeed(volumen);
  } finally {
    await connA.close();
    console.log('Conexion cerrada (Modelo A)');
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Error en seed_a:', err);
    process.exit(1);
  });
}

module.exports = { ejecutarSeed };

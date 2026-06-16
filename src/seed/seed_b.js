// Seed Modelo B — base de datos "EventosOptimizado"
// Uso: node src/seed/seed_b.js <volumen>

const fs = require('fs');
const path = require('path');
const { faker } = require('@faker-js/faker');
const { connB, conectarB } = require('../db');

const ClienteB = require('../models/modeloB/ClienteB');
const EventoB = require('../models/modeloB/EventoB');
const OrdenB = require('../models/modeloB/OrdenB');
const InventarioB = require('../models/modeloB/InventarioB');

const TAMANO_LOTE = 2000;
const TIPOS_TICKET = ['General', 'VIP', 'Platino'];
const IDS_TICKET = ['T-001', 'T-002', 'T-003'];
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

function generarTickets() {
  return TIPOS_TICKET.map((tipo, i) => {
    const disponibles = faker.number.int({ min: 100, max: 1000 });
    return {
      id_ticket: IDS_TICKET[i],
      tipo_ticket: tipo,
      precio: faker.number.float({ min: 10, max: 500, fractionDigits: 2 }),
      disponibles,
      vendidos: 0,
      restantes: disponibles
    };
  });
}

function generarEvento() {
  return {
    titulo: faker.company.catchPhrase(),
    sede: faker.company.name(),
    direccion: faker.location.streetAddress(),
    categoria: faker.helpers.arrayElement(CATEGORIAS),
    descripcion: faker.lorem.paragraph(),
    fechas: generarFechas(),
    tickets: generarTickets()
  };
}

function generarOrden(evento, cliente) {
  const cantidadItems = faker.number.int({ min: 1, max: evento.tickets.length });
  const ticketsSeleccionados = faker.helpers.arrayElements(evento.tickets, cantidadItems);

  const pedido = ticketsSeleccionados.map((ticket) => {
    const cantidad = faker.number.int({ min: 1, max: 5 });
    const subtotal = cantidad * ticket.precio;
    return {
      evento_id: evento._id,
      nombre_evento: evento.titulo,
      id_ticket: ticket.id_ticket,
      tipo_ticket: ticket.tipo_ticket,
      cantidad,
      precio_unitario: ticket.precio,
      subtotal
    };
  });

  const total = pedido.reduce((acc, item) => acc + item.subtotal, 0);

  return {
    cliente_id: cliente._id,
    cliente_snapshot: {
      nombre_completo: `${cliente.nombre.nombre} ${cliente.nombre.apellido_paterno} ${cliente.nombre.apellido_materno}`,
      email: cliente.email
    },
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
  console.log(`\n=== Seed Modelo B | volumen: ${volumen} ===`);

  console.log('Limpiando colecciones...');
  await Promise.all([
    ClienteB.deleteMany({}),
    EventoB.deleteMany({}),
    OrdenB.deleteMany({}),
    InventarioB.deleteMany({})
  ]);

  console.log(`Generando ${volumen} clientes...`);
  const clientesData = Array.from({ length: volumen }, (_, i) => generarCliente(i));
  const clientes = await insertarEnLotes(ClienteB, clientesData);

  const numEventos = Math.max(10, Math.floor(volumen / 100));
  console.log(`Generando ${numEventos} eventos (con tickets embebidos)...`);
  const eventosData = Array.from({ length: numEventos }, generarEvento);
  const eventos = await insertarEnLotes(EventoB, eventosData);

  console.log('Generando inventario...');
  const inventarioData = [];
  for (const evento of eventos) {
    for (const ticket of evento.tickets) {
      inventarioData.push({
        evento_id: evento._id,
        id_ticket: ticket.id_ticket,
        tipo_ticket: ticket.tipo_ticket,
        disponibles: ticket.disponibles,
        vendidos: ticket.vendidos,
        restantes: ticket.restantes
      });
    }
  }
  const inventarios = await insertarEnLotes(InventarioB, inventarioData);

  console.log(`Generando ${volumen} ordenes...`);
  const ordenesData = [];
  for (let i = 0; i < volumen; i++) {
    const evento = faker.helpers.arrayElement(eventos);
    const cliente = faker.helpers.arrayElement(clientes);
    ordenesData.push(generarOrden(evento, cliente));
  }
  const ordenes = await insertarEnLotes(OrdenB, ordenesData);

  const eventoRef = eventos[0];
  const inventarioRef = inventarios.find(
    (inv) => inv.evento_id.toString() === eventoRef._id.toString()
  );
  const ids = {
    eventoId: eventoRef._id.toString(),
    clienteId: clientes[0]._id.toString(),
    inventarioId: inventarioRef._id.toString(),
    ordenId: ordenes[0]._id.toString()
  };

  const rutaIds = path.join(__dirname, 'ids_b.json');
  fs.writeFileSync(rutaIds, JSON.stringify(ids, null, 2));
  console.log(`IDs guardados en ${rutaIds}`);
  console.log(`=== Seed Modelo B completado (volumen ${volumen}) ===`);
}

async function main() {
  const volumen = parseInt(process.argv[2], 10);
  if (!volumen || volumen <= 0) {
    throw new Error('Uso: node src/seed/seed_b.js <volumen>');
  }

  await conectarB();
  try {
    await ejecutarSeed(volumen);
  } finally {
    await connB.close();
    console.log('Conexion cerrada (Modelo B)');
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Error en seed_b:', err);
    process.exit(1);
  });
}

module.exports = { ejecutarSeed };

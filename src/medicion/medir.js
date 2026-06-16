// Medicion de latencia: Modelo A (normalizado) vs Modelo B (desnormalizado)
// Uso: node src/medicion/medir.js

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { execSync } = require('child_process');
const { faker } = require('@faker-js/faker');
const { connA, connB, conectarA, conectarB } = require('../db');

const ClienteA = require('../models/modeloA/ClienteA');
const EventoA = require('../models/modeloA/EventoA');
const TicketA = require('../models/modeloA/TicketA');
const OrdenA = require('../models/modeloA/OrdenA');

const ClienteB = require('../models/modeloB/ClienteB');
const EventoB = require('../models/modeloB/EventoB');
const OrdenB = require('../models/modeloB/OrdenB');
const InventarioB = require('../models/modeloB/InventarioB');

const VOLUMENES = [1000, 10000, 100000];
const ITERACIONES = 35;
const ENDPOINTS = ['R1', 'R2', 'R3', 'R4', 'R5', 'W1', 'W2', 'W3', 'W4', 'W5'];
const TIPOS_TICKET = ['General', 'VIP', 'Platino'];
const CATEGORIAS = ['Concierto', 'Conferencia', 'Deportivo', 'Teatro', 'Festival'];
const METODOS_PAGO = ['tarjeta', 'paypal', 'efectivo', 'transferencia'];
const ESTADOS_PAGO = ['pagado', 'pendiente', 'cancelado'];

const RUTA_IDS_A = path.join(__dirname, '..', 'seed', 'ids_a.json');
const RUTA_IDS_B = path.join(__dirname, '..', 'seed', 'ids_b.json');
const RUTA_RESULTADOS = path.join(__dirname, '..', '..', 'resultados', 'mediciones.csv');

// --- Generadores de datos ---

let contadorClienteW1 = 0;

function generarClienteData() {
  contadorClienteW1++;
  const [usuario, dominio] = faker.internet.email().split('@');
  return {
    nombre: {
      nombre: faker.person.firstName(),
      apellido_paterno: faker.person.lastName(),
      apellido_materno: faker.person.lastName()
    },
    email: `${usuario}.w1.${contadorClienteW1}@${dominio}`,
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

function generarEventoABase() {
  return {
    titulo: faker.company.catchPhrase(),
    sede: faker.company.name(),
    direccion: faker.location.streetAddress(),
    categoria: faker.helpers.arrayElement(CATEGORIAS),
    descripcion: faker.lorem.paragraph(),
    fechas: generarFechas()
  };
}

function generarTicketsAData(eventoId) {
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

function generarEventoBData() {
  const base = generarEventoABase();
  base.tickets = TIPOS_TICKET.map((tipo, i) => {
    const disponibles = faker.number.int({ min: 100, max: 1000 });
    return {
      id_ticket: `T-00${i + 1}`,
      tipo_ticket: tipo,
      precio: faker.number.float({ min: 10, max: 500, fractionDigits: 2 }),
      disponibles,
      vendidos: 0,
      restantes: disponibles
    };
  });
  return base;
}

function generarOrdenAData(ids) {
  const tipoTicket = faker.helpers.arrayElement(TIPOS_TICKET);
  const precioUnitario = faker.number.float({ min: 10, max: 500, fractionDigits: 2 });
  const cantidad = faker.number.int({ min: 1, max: 5 });
  const subtotal = cantidad * precioUnitario;

  return {
    evento_id: ids.eventoId,
    cliente_id: ids.clienteId,
    titulo: faker.company.catchPhrase(),
    fecha_pedido: new Date(),
    pedido: [
      {
        ticket_id: ids.ticketId,
        tipo_ticket: tipoTicket,
        cantidad,
        precio_unitario: precioUnitario,
        subtotal
      }
    ],
    pago: {
      metodo: faker.helpers.arrayElement(METODOS_PAGO),
      estado: faker.helpers.arrayElement(ESTADOS_PAGO),
      total: subtotal,
      nota: faker.lorem.sentence(),
      fecha_pago: new Date()
    }
  };
}

function generarOrdenBData(ids) {
  const tipoTicket = faker.helpers.arrayElement(TIPOS_TICKET);
  const precioUnitario = faker.number.float({ min: 10, max: 500, fractionDigits: 2 });
  const cantidad = faker.number.int({ min: 1, max: 5 });
  const subtotal = cantidad * precioUnitario;

  return {
    cliente_id: ids.clienteId,
    cliente_snapshot: {
      nombre_completo: faker.person.fullName(),
      email: faker.internet.email()
    },
    titulo: faker.company.catchPhrase(),
    fecha_pedido: new Date(),
    pedido: [
      {
        evento_id: ids.eventoId,
        nombre_evento: faker.company.catchPhrase(),
        id_ticket: 'T-001',
        tipo_ticket: tipoTicket,
        cantidad,
        precio_unitario: precioUnitario,
        subtotal
      }
    ],
    pago: {
      metodo: faker.helpers.arrayElement(METODOS_PAGO),
      estado: faker.helpers.arrayElement(ESTADOS_PAGO),
      total: subtotal,
      nota: faker.lorem.sentence(),
      fecha_pago: new Date()
    }
  };
}

// --- Operaciones medidas ---

async function ejecutarOperacion(modelo, endpoint, ids) {
  if (modelo === 'A') {
    switch (endpoint) {
      case 'R1':
        return EventoA.find({}, 'titulo sede categoria fechas');
      case 'R2':
        await EventoA.findById(ids.eventoId);
        return TicketA.find({ evento_id: ids.eventoId });
      case 'R3':
        return TicketA.find({ evento_id: ids.eventoId }, 'tipo_ticket disponibles restantes');
      case 'R4':
        return OrdenA.find({ evento_id: ids.eventoId })
          .populate('cliente_id', 'nombre email')
          .populate('pedido.ticket_id', 'tipo_ticket precio');
      case 'R5':
        return OrdenA.find({ evento_id: ids.eventoId })
          .populate('cliente_id', 'nombre email');
      case 'W1':
        return ClienteA.create(generarClienteData());
      case 'W2': {
        const evento = await EventoA.create(generarEventoABase());
        return TicketA.insertMany(generarTicketsAData(evento._id));
      }
      case 'W3':
        return OrdenA.create(generarOrdenAData(ids));
      case 'W4':
        return TicketA.findByIdAndUpdate(ids.ticketId, { $inc: { vendidos: 1, restantes: -1 } });
      case 'W5': {
        await OrdenA.findByIdAndUpdate(ids.ordenId, { $set: { 'pago.estado': 'Confirmado' } });
        return EventoA.updateOne({ _id: ids.eventoId }, { $inc: { 'fechas.0.asistentes': 1 } });
      }
      default:
        throw new Error(`Endpoint desconocido para Modelo A: ${endpoint}`);
    }
  }

  // Modelo B
  switch (endpoint) {
    case 'R1':
      return EventoB.find({}, 'titulo sede categoria fechas');
    case 'R2':
      return EventoB.findById(ids.eventoId);
    case 'R3':
      return InventarioB.find({ evento_id: ids.eventoId }, 'tipo_ticket disponibles restantes');
    case 'R4':
      return OrdenB.find({ 'pedido.evento_id': ids.eventoId });
    case 'R5':
      return OrdenB.find({ 'pedido.evento_id': ids.eventoId }, 'cliente_snapshot pedido');
    case 'W1':
      return ClienteB.create(generarClienteData());
    case 'W2':
      return EventoB.create(generarEventoBData());
    case 'W3': {
      const cliente = await ClienteB.findById(ids.clienteId).lean();
      const data = generarOrdenBData(ids);
      data.cliente_snapshot = {
        nombre_completo: `${cliente.nombre.nombre} ${cliente.nombre.apellido_paterno} ${cliente.nombre.apellido_materno}`,
        email: cliente.email
      };
      return OrdenB.create(data);
    }
    case 'W4':
      return InventarioB.findByIdAndUpdate(ids.inventarioId, { $inc: { vendidos: 1, restantes: -1 } });
    case 'W5': {
      await OrdenB.findByIdAndUpdate(ids.ordenId, { $set: { 'pago.estado': 'Confirmado' } });
      return EventoB.updateOne({ _id: ids.eventoId }, { $inc: { 'fechas.0.asistentes': 1 } });
    }
    default:
      throw new Error(`Endpoint desconocido para Modelo B: ${endpoint}`);
  }
}

// --- Utilidades ---

function correrSeed(script, volumen, maxIntentos = 3) {
  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      console.log(`Ejecutando ${script} con volumen ${volumen}... (intento ${intento}/${maxIntentos})`);
      execSync(`node ${script} ${volumen}`, { stdio: 'inherit', cwd: path.join(__dirname, '..', '..') });
      return;
    } catch (err) {
      if (intento < maxIntentos) {
        console.error(`Seed fallido, reintentando en 8s...`);
        execSync('ping -n 9 127.0.0.1 > nul', { shell: true });
      } else {
        throw new Error(`Seed ${script} fallido tras ${maxIntentos} intentos: ${err.message}`);
      }
    }
  }
}

function leerIds(ruta) {
  return JSON.parse(fs.readFileSync(ruta, 'utf-8'));
}

function escribirCSV(filas) {
  const encabezado = 'modelo,volumen,endpoint,iteracion,latencia_ms\n';
  const lineas = filas.map(
    (f) => `${f.modelo},${f.volumen},${f.endpoint},${f.iteracion},${f.latencia_ms.toFixed(4)}`
  );
  fs.writeFileSync(RUTA_RESULTADOS, encabezado + lineas.join('\n') + '\n');
  console.log(`Resultados guardados en ${RUTA_RESULTADOS}`);
}

// --- Flujo principal ---

async function main() {
  await Promise.all([conectarA(), conectarB()]);
  console.log('Conexiones listas (Modelo A y Modelo B)');

  const filas = [];

  try {
    for (const volumen of VOLUMENES) {
      correrSeed(path.join('src', 'seed', 'seed_a.js'), volumen);
      correrSeed(path.join('src', 'seed', 'seed_b.js'), volumen);

      const idsA = leerIds(RUTA_IDS_A);
      const idsB = leerIds(RUTA_IDS_B);

      for (const modelo of ['A', 'B']) {
        const ids = modelo === 'A' ? idsA : idsB;

        for (const endpoint of ENDPOINTS) {
          for (let iteracion = 1; iteracion <= ITERACIONES; iteracion++) {
            try {
              const inicio = performance.now();
              await ejecutarOperacion(modelo, endpoint, ids);
              const fin = performance.now();

              filas.push({ modelo, volumen, endpoint, iteracion, latencia_ms: fin - inicio });
            } catch (err) {
              console.error(
                `Error modelo ${modelo}, volumen ${volumen}, endpoint ${endpoint}, iter ${iteracion}:`,
                err.message
              );
            }
          }

          console.log(`Completado: modelo ${modelo}, volumen ${volumen}, endpoint ${endpoint} (35 iteraciones)`);
        }
      }
    }

    escribirCSV(filas);
  } catch (err) {
    if (filas.length > 0) {
      console.error(`\nError: ${err.message}`);
      console.log(`Guardando ${filas.length} mediciones parciales...`);
      escribirCSV(filas);
    }
    throw err;
  } finally {
    await Promise.all([connA.close(), connB.close()]);
    console.log('Conexiones cerradas');
  }
}

main().catch((err) => {
  console.error('Error en medir.js:', err);
  process.exit(1);
});

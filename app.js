const express = require('express');
const { connA, connB, conectarA, conectarB } = require('./src/db');

const ClienteA = require('./src/models/modeloA/ClienteA');
const EventoA = require('./src/models/modeloA/EventoA');
const TicketA = require('./src/models/modeloA/TicketA');
const OrdenA = require('./src/models/modeloA/OrdenA');

const ClienteB = require('./src/models/modeloB/ClienteB');
const EventoB = require('./src/models/modeloB/EventoB');
const OrdenB = require('./src/models/modeloB/OrdenB');
const InventarioB = require('./src/models/modeloB/InventarioB');

const app = express();
app.use(express.json());

// ============================================================
// MODELO A  —  /api/a
// ============================================================
const routerA = express.Router();

// R1 — GET /eventos
routerA.get('/eventos', async (req, res) => {
  try {
    const eventos = await EventoA.find({}, 'titulo sede categoria fechas');
    res.json(eventos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R2 — GET /eventos/:id/detalle
routerA.get('/eventos/:id/detalle', async (req, res) => {
  try {
    const [evento, tickets] = await Promise.all([
      EventoA.findById(req.params.id),
      TicketA.find({ evento_id: req.params.id })
    ]);
    if (!evento) return res.status(404).json({ error: 'Evento no encontrado' });
    res.json({ evento, tickets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R3 — GET /eventos/:id/disponibilidad
routerA.get('/eventos/:id/disponibilidad', async (req, res) => {
  try {
    const tickets = await TicketA.find(
      { evento_id: req.params.id },
      'tipo_ticket disponibles restantes'
    );
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R4 — GET /eventos/:id/ventas
routerA.get('/eventos/:id/ventas', async (req, res) => {
  try {
    const ordenes = await OrdenA.find({ evento_id: req.params.id })
      .populate('cliente_id', 'nombre email')
      .populate('pedido.ticket_id', 'tipo_ticket precio');
    res.json(ordenes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R5 — GET /eventos/:id/asistentes
routerA.get('/eventos/:id/asistentes', async (req, res) => {
  try {
    const ordenes = await OrdenA.find({ evento_id: req.params.id })
      .populate('cliente_id', 'nombre email');
    res.json(ordenes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W1 — POST /usuarios
routerA.post('/usuarios', async (req, res) => {
  try {
    const cliente = await ClienteA.create(req.body);
    res.status(201).json(cliente);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W2 — POST /eventos  (body: { ...eventoData, tickets: [...] })
routerA.post('/eventos', async (req, res) => {
  try {
    const { tickets: ticketsData, ...eventoData } = req.body;
    const evento = await EventoA.create(eventoData);
    const tickets = ticketsData
      ? await TicketA.insertMany(ticketsData.map((t) => ({ ...t, evento_id: evento._id })))
      : [];
    res.status(201).json({ evento, tickets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W3 — POST /ordenes
routerA.post('/ordenes', async (req, res) => {
  try {
    const orden = await OrdenA.create(req.body);
    res.status(201).json(orden);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W4 — PATCH /tickets/:id/disponibilidad  (body: { cantidad })
routerA.patch('/tickets/:id/disponibilidad', async (req, res) => {
  try {
    const cantidad = req.body.cantidad ?? 1;
    const ticket = await TicketA.findByIdAndUpdate(
      req.params.id,
      { $inc: { vendidos: cantidad, restantes: -cantidad } },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W5 — POST /ordenes/:id/checkin
routerA.post('/ordenes/:id/checkin', async (req, res) => {
  try {
    const orden = await OrdenA.findByIdAndUpdate(
      req.params.id,
      { $set: { 'pago.estado': 'Confirmado' } },
      { new: true }
    );
    if (!orden) return res.status(404).json({ error: 'Orden no encontrada' });
    await EventoA.updateOne(
      { _id: orden.evento_id },
      { $inc: { 'fechas.0.asistentes': 1 } }
    );
    res.json({ ok: true, orden });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use('/api/a', routerA);

// ============================================================
// MODELO B  —  /api/b
// ============================================================
const routerB = express.Router();

// R1 — GET /eventos
routerB.get('/eventos', async (req, res) => {
  try {
    const eventos = await EventoB.find({}, 'titulo sede categoria fechas');
    res.json(eventos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R2 — GET /eventos/:id/detalle
routerB.get('/eventos/:id/detalle', async (req, res) => {
  try {
    const evento = await EventoB.findById(req.params.id);
    if (!evento) return res.status(404).json({ error: 'Evento no encontrado' });
    res.json(evento);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R3 — GET /eventos/:id/disponibilidad
routerB.get('/eventos/:id/disponibilidad', async (req, res) => {
  try {
    const inventario = await InventarioB.find(
      { evento_id: req.params.id },
      'tipo_ticket disponibles restantes'
    );
    res.json(inventario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R4 — GET /eventos/:id/ventas
routerB.get('/eventos/:id/ventas', async (req, res) => {
  try {
    const ordenes = await OrdenB.find({ 'pedido.evento_id': req.params.id });
    res.json(ordenes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// R5 — GET /eventos/:id/asistentes
routerB.get('/eventos/:id/asistentes', async (req, res) => {
  try {
    const ordenes = await OrdenB.find(
      { 'pedido.evento_id': req.params.id },
      'cliente_snapshot pedido'
    );
    res.json(ordenes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W1 — POST /usuarios
routerB.post('/usuarios', async (req, res) => {
  try {
    const cliente = await ClienteB.create(req.body);
    res.status(201).json(cliente);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W2 — POST /eventos  (tickets embebidos en el body)
routerB.post('/eventos', async (req, res) => {
  try {
    const evento = await EventoB.create(req.body);
    res.status(201).json(evento);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W3 — POST /ordenes  (snapshot construido desde cliente_id)
routerB.post('/ordenes', async (req, res) => {
  try {
    const cliente = await ClienteB.findById(req.body.cliente_id, 'nombre email');
    if (!cliente) return res.status(404).json({ error: 'Cliente no encontrado' });
    const nombreCompleto = `${cliente.nombre.nombre} ${cliente.nombre.apellido_paterno} ${cliente.nombre.apellido_materno}`;
    const orden = await OrdenB.create({
      ...req.body,
      cliente_snapshot: { nombre_completo: nombreCompleto, email: cliente.email }
    });
    res.status(201).json(orden);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W4 — PATCH /tickets/:id/disponibilidad  (body: { cantidad })
routerB.patch('/tickets/:id/disponibilidad', async (req, res) => {
  try {
    const cantidad = req.body.cantidad ?? 1;
    const inv = await InventarioB.findByIdAndUpdate(
      req.params.id,
      { $inc: { vendidos: cantidad, restantes: -cantidad } },
      { new: true }
    );
    if (!inv) return res.status(404).json({ error: 'Inventario no encontrado' });
    res.json(inv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// W5 — POST /ordenes/:id/checkin
routerB.post('/ordenes/:id/checkin', async (req, res) => {
  try {
    const orden = await OrdenB.findByIdAndUpdate(
      req.params.id,
      { $set: { 'pago.estado': 'Confirmado' } },
      { new: true }
    );
    if (!orden) return res.status(404).json({ error: 'Orden no encontrada' });
    const eventoId = orden.pedido[0]?.evento_id;
    if (eventoId) {
      await EventoB.updateOne({ _id: eventoId }, { $inc: { 'fechas.0.asistentes': 1 } });
    }
    res.json({ ok: true, orden });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use('/api/b', routerB);

// ============================================================
// Inicio del servidor
// ============================================================
const PORT = process.env.PORT || 3000;

async function main() {
  await Promise.all([conectarA(), conectarB()]);
  app.listen(PORT, () => console.log(`Servidor escuchando en http://localhost:${PORT}`));
}

main().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});

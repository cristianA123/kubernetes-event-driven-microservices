const express = require('express');
const { connect, StringCodec } = require('nats');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;
const NATS_URL = process.env.NATS_URL || 'nats://localhost:4222';

let js = null;
const sc = StringCodec();
const orders = [];

async function connectNats() {
  try {
    const nc = await connect({ servers: NATS_URL });
    const jsm = await nc.jetstreamManager();

    // Crear el stream ORDERS si no existe — idempotente
    try {
      await jsm.streams.add({
        name: 'ORDERS',
        subjects: ['orders.*'],
        retention: 'limits',
        max_msgs: 10000,
        max_age: 86400000000000, // 24 horas en nanosegundos
      });
      console.log('[order-service] stream ORDERS creado en JetStream');
    } catch (err) {
      if (err.message?.includes('stream name already in use')) {
        console.log('[order-service] stream ORDERS ya existe');
      } else {
        throw err;
      }
    }

    js = nc.jetstream();
    console.log(`[order-service] conectado a NATS JetStream en ${NATS_URL}`);
  } catch (err) {
    console.warn(`[order-service] NATS no disponible: ${err.message}`);
  }
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'order-service' }));

app.get('/orders', (req, res) => res.json(orders));

app.get('/orders/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
  res.json(order);
});

app.post('/orders', async (req, res) => {
  const { monto, moneda = 'USD', tipo = 'compra' } = req.body;

  if (!monto || monto <= 0) {
    return res.status(400).json({ error: 'El campo monto es requerido y debe ser mayor a 0' });
  }

  const tipoCambio = tipo === 'compra' ? 3.72 : 3.78;
  const order = {
    id: `ORD-${Date.now()}`,
    monto,
    moneda,
    tipo,
    tipoCambio,
    total: +(monto * tipoCambio).toFixed(2),
    estado: 'pendiente',
    creadoEn: new Date().toISOString(),
  };

  orders.push(order);

  if (js) {
    const pubAck = await js.publish('orders.created', sc.encode(JSON.stringify(order)));
    console.log(`[order-service] evento JetStream publicado → orders.created | seq:${pubAck.seq} | ${order.id}`);
  }

  res.status(201).json(order);
});

app.post('/orders2', async (req, res) => {
  
  const payload = {
    name: "cristian",
    age: 30,
  };

  if (js) {
    const pubAck = await js.publish('CRISTIAN.creado', sc.encode(JSON.stringify(payload)));
    console.log(`[order-service] evento JetStream publicado → CRISTIAN | seq:${pubAck.seq} | ${payload.name}`);
  }

  res.status(201).json(payload);
});

connectNats().then(() => {
  app.listen(PORT, () => console.log(`[order-service] corriendo en puerto ${PORT}`));
});

const express = require('express');
const { connect, StringCodec, AckPolicy } = require('nats');

const app = express();
const PORT = process.env.PORT || 3003;
const NATS_URL = process.env.NATS_URL || 'nats://localhost:4222';

const sc = StringCodec();
const notificaciones = [];

async function setupJetStream(nc) {
  const jsm = await nc.jetstreamManager();

  // Crear stream si no existe — idempotente, por si order-service aún no arrancó
  try {
    await jsm.streams.add({
      name: 'ORDERS',
      subjects: ['orders.*'],
      retention: 'limits',
      max_msgs: 10000,
      max_age: 86400000000000,
    });
    console.log('[notification-service] stream ORDERS creado');
  } catch (err) {
    if (!err.message?.includes('stream name already in use')) throw err;
  }

  try {
    await jsm.streams.add({
      name: 'CRISTIAN',
      subjects: ['CRISTIAN.*'],
      retention: 'limits',
      max_msgs: 10000,
      max_age: 86400000000000,
    });
    console.log('[notification-service] stream CRISTIAN creado');
  } catch (err) {
    if (!err.message?.includes('stream name already in use')) throw err;
  }

  try {
    await jsm.consumers.add('ORDERS', {
      durable_name: 'notification-svc',
      ack_policy: AckPolicy.Explicit,
      filter_subject: 'orders.created',
    });
    console.log('[notification-service] consumer durable "notification-svc" registrado');
  } catch (err) {
    if (!err.message?.includes('consumer name already in use')) throw err;
    console.log('[notification-service] consumer ya existe, reconectando...');
  }

    try {
    await jsm.consumers.add('CRISTIAN', {
      durable_name: 'CRISTIAN-EMPLEADO',
      ack_policy: AckPolicy.Explicit,
      filter_subject: 'CRISTIAN.*',
    });
    console.log('[notification-service] consumer durable "notification-svc" registrado');
  } catch (err) {
    if (!err.message?.includes('consumer name already in use')) throw err;
    console.log('[notification-service] consumer ya existe, reconectando...');
  }

  const js = nc.jetstream();
  const consumer = await js.consumers.get('ORDERS', 'notification-svc');
  const consumerCristian = await js.consumers.get('CRISTIAN', 'CRISTIAN-EMPLEADO');
  console.log('[notification-service] consumiendo mensajes de ORDERS y CRISTIAN');
  console.log('[notification-service] escuchando orders.created via JetStream');

  (async () => {
    const messages = await consumer.consume();
    for await (const msg of messages) {
      const order = JSON.parse(sc.decode(msg.data));
      const notif = {
        id: `NOTIF-${Date.now()}`,
        tipo: 'orden_creada',
        mensaje: `Nueva orden ${order.id}: ${order.tipo} de ${order.monto} ${order.moneda} a tipo ${order.tipoCambio}`,
        ordenId: order.id,
        jetStreamSeq: msg.seq,
        enviadoEn: new Date().toISOString(),
      };
      notificaciones.push(notif);
      msg.ack();
      console.log(`[notification-service] ✓ ack seq:${msg.seq} → ${notif.mensaje}`);
    }
  })();

  (async () => {
    const messages = await consumerCristian.consume();
    for await (const msg of messages) {
      const data = JSON.parse(sc.decode(msg.data));
      console.log(`[notification-service] mensaje CRISTIAN recibido:`, data);
      console.log(`aqui es donde se llama al caso de uso`);
      console.log(data);
      console.log(`aqui es donde se llama al caso de uso`);
      msg.ack();
    }
  })();
}

async function connectNats(retries = 10, delayMs = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      const nc = await connect({ servers: NATS_URL });
      console.log(`[notification-service] conectado a NATS en ${NATS_URL}`);
      await setupJetStream(nc);
      return;
    } catch (err) {
      console.warn(`[notification-service] intento ${i}/${retries} fallido: ${err.message}`);
      if (i < retries) await new Promise(r => setTimeout(r, delayMs));
    }
  }
  console.warn('[notification-service] no se pudo conectar a NATS, corriendo sin mensajería');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }));

app.get('/notifications', (req, res) => res.json(notificaciones));

connectNats().then(() => {
  app.listen(PORT, () => console.log(`[notification-service] corriendo en puerto ${PORT}`));
});

const express = require('express');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3000;
const NATS_MONITOR_URL = process.env.NATS_MONITOR_URL || 'http://nats-headless.messaging.svc.cluster.local:8222';

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

app.get('/api/nats', async (req, res) => {
  try {
    const [varz, jsz, connz] = await Promise.all([
      fetchJson(`${NATS_MONITOR_URL}/varz`),
      fetchJson(`${NATS_MONITOR_URL}/jsz?streams=true&consumers=true`),
      fetchJson(`${NATS_MONITOR_URL}/connz`),
    ]);

    const streamsDetail = [];
    for (const stream of (jsz.account_details?.[0]?.stream_detail || [])) {
      const detail = await fetchJson(`${NATS_MONITOR_URL}/jsz?stream=${stream.name}&consumers=true`).catch(() => null);
      streamsDetail.push({ name: stream.name, state: stream.state, consumers: stream.consumer_detail || [] });
    }

    res.json({ varz, jsz, connz, streamsDetail });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'admin-service' }));

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FLOCI — Panel de NATS JetStream</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0f1117; color: #e2e8f0; min-height: 100vh; }

    header { background: #1a1d2e; border-bottom: 1px solid #2d3148; padding: 16px 32px; display: flex; align-items: center; gap: 16px; }
    header h1 { font-size: 18px; font-weight: 600; color: #fff; }
    header .badge { background: #6366f1; color: #fff; font-size: 11px; padding: 2px 8px; border-radius: 9999px; font-weight: 500; }
    .refresh-info { margin-left: auto; font-size: 12px; color: #64748b; }

    main { padding: 24px 32px; display: grid; gap: 20px; }

    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    .card { background: #1a1d2e; border: 1px solid #2d3148; border-radius: 10px; padding: 16px 20px; }
    .card .label { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #64748b; margin-bottom: 6px; }
    .card .value { font-size: 28px; font-weight: 700; color: #fff; }
    .card .sub { font-size: 12px; color: #64748b; margin-top: 4px; }

    .section { background: #1a1d2e; border: 1px solid #2d3148; border-radius: 10px; overflow: hidden; }
    .section-header { padding: 14px 20px; border-bottom: 1px solid #2d3148; font-size: 13px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: .06em; display: flex; align-items: center; gap: 8px; }

    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { padding: 10px 16px; text-align: left; font-size: 11px; font-weight: 500; color: #64748b; text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid #2d3148; }
    td { padding: 12px 16px; border-bottom: 1px solid #1e2235; color: #cbd5e1; }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: #1e2235; }

    .pill { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 500; }
    .pill-green  { background: #14532d55; color: #4ade80; border: 1px solid #166534; }
    .pill-yellow { background: #71350055; color: #fbbf24; border: 1px solid #92400e; }
    .pill-red    { background: #7f1d1d55; color: #f87171; border: 1px solid #991b1b; }
    .pill-gray   { background: #1e293b; color: #94a3b8; border: 1px solid #334155; }

    .mono { font-family: 'Fira Code', 'Cascadia Code', monospace; font-size: 12px; color: #a5b4fc; }
    .empty { padding: 32px; text-align: center; color: #475569; font-size: 13px; }
    .error-box { background: #7f1d1d33; border: 1px solid #991b1b; border-radius: 8px; padding: 12px 16px; color: #fca5a5; font-size: 13px; }

    #last-update { color: #475569; font-size: 12px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 6px; }
    .dot-green { background: #4ade80; box-shadow: 0 0 6px #4ade80; }
    .dot-red   { background: #f87171; }
  </style>
</head>
<body>

<header>
  <span>🚀</span>
  <h1>FLOCI — Panel NATS JetStream</h1>
  <span class="badge">local</span>
  <span class="refresh-info">Actualiza cada 5s &nbsp;·&nbsp; <span id="last-update">—</span></span>
</header>

<main>
  <div id="error-area"></div>

  <div class="cards" id="stats-cards">
    <div class="card"><div class="label">Estado</div><div class="value" id="stat-status">—</div></div>
    <div class="card"><div class="label">Streams</div><div class="value" id="stat-streams">—</div></div>
    <div class="card"><div class="label">Mensajes totales</div><div class="value" id="stat-messages">—</div></div>
    <div class="card"><div class="label">Consumers activos</div><div class="value" id="stat-consumers">—</div></div>
    <div class="card"><div class="label">Conexiones</div><div class="value" id="stat-conns">—</div></div>
    <div class="card"><div class="label">Versión NATS</div><div class="value" style="font-size:18px" id="stat-version">—</div><div class="sub" id="stat-uptime"></div></div>
  </div>

  <div class="section">
    <div class="section-header">📦 Streams</div>
    <div id="streams-table"><div class="empty">Cargando…</div></div>
  </div>

  <div class="section">
    <div class="section-header">👥 Consumers</div>
    <div id="consumers-table"><div class="empty">Cargando…</div></div>
  </div>
</main>

<script>
async function load() {
  const errorArea = document.getElementById('error-area');
  try {
    const res = await fetch('/api/nats');
    const data = await res.json();

    if (data.error) {
      errorArea.innerHTML = '<div class="error-box">⚠️ No se pudo conectar a NATS: ' + data.error + '</div>';
      return;
    }
    errorArea.innerHTML = '';

    const js = data.jsz;
    const v  = data.varz;
    const c  = data.connz;

    document.getElementById('stat-status').innerHTML   = '<span class="dot dot-green"></span>OK';
    document.getElementById('stat-streams').textContent  = js.streams ?? 0;
    document.getElementById('stat-messages').textContent = js.messages ?? 0;
    document.getElementById('stat-consumers').textContent = js.consumers ?? 0;
    document.getElementById('stat-conns').textContent   = c.num_connections ?? 0;
    document.getElementById('stat-version').textContent = v.version ?? '—';
    document.getElementById('stat-uptime').textContent  = 'uptime: ' + (v.uptime ?? '—');
    document.getElementById('last-update').textContent  = new Date().toLocaleTimeString('es-PE');

    // Streams table
    const streams = data.streamsDetail ?? [];
    if (streams.length === 0) {
      document.getElementById('streams-table').innerHTML = '<div class="empty">Sin streams. Crea una orden para ver el stream ORDERS.</div>';
    } else {
      let html = '<table><thead><tr><th>Nombre</th><th>Mensajes</th><th>Tamaño</th><th>Primer msg</th><th>Último msg</th><th>Consumers</th></tr></thead><tbody>';
      for (const s of streams) {
        const st = s.state ?? {};
        html += '<tr>'
          + '<td class="mono">' + s.name + '</td>'
          + '<td>' + (st.messages ?? 0) + '</td>'
          + '<td>' + formatBytes(st.bytes ?? 0) + '</td>'
          + '<td class="mono">' + fmtTime(st.first_ts) + '</td>'
          + '<td class="mono">' + fmtTime(st.last_ts)  + '</td>'
          + '<td>' + (st.consumer_count ?? 0) + '</td>'
          + '</tr>';
      }
      html += '</tbody></table>';
      document.getElementById('streams-table').innerHTML = html;
    }

    // Consumers table
    const allConsumers = streams.flatMap(s =>
      (s.consumers ?? []).map(c => ({ ...c, stream: s.name }))
    );
    if (allConsumers.length === 0) {
      document.getElementById('consumers-table').innerHTML = '<div class="empty">Sin consumers registrados.</div>';
    } else {
      let html = '<table><thead><tr><th>Consumer</th><th>Stream</th><th>Pendientes</th><th>Sin procesar</th><th>Reentregas</th><th>Estado</th></tr></thead><tbody>';
      for (const c of allConsumers) {
        const numPending    = c.num_pending    ?? 0;
        const numRedelivered = c.num_redelivered ?? 0;
        const ackPending    = c.num_ack_pending ?? 0;
        let estado, pill;
        if (numRedelivered > 0)  { estado = 'Con errores';  pill = 'pill-red'; }
        else if (numPending > 0) { estado = 'Con pendientes'; pill = 'pill-yellow'; }
        else                     { estado = 'Al día';        pill = 'pill-green'; }

        html += '<tr>'
          + '<td class="mono">' + (c.name ?? '—') + '</td>'
          + '<td class="mono">' + c.stream + '</td>'
          + '<td>' + ackPending + '</td>'
          + '<td>' + numPending + '</td>'
          + '<td>' + numRedelivered + '</td>'
          + '<td><span class="pill ' + pill + '">' + estado + '</span></td>'
          + '</tr>';
      }
      html += '</tbody></table>';
      document.getElementById('consumers-table').innerHTML = html;
    }

  } catch (err) {
    errorArea.innerHTML = '<div class="error-box">⚠️ Error al cargar datos: ' + err.message + '</div>';
    document.getElementById('stat-status').innerHTML = '<span class="dot dot-red"></span>Error';
  }
}

function formatBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
  return (b / (1024 * 1024)).toFixed(1) + ' MB';
}

function fmtTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString('es-PE');
}

load();
setInterval(load, 5000);
</script>
</body>
</html>`);
});

app.listen(PORT, () => console.log(`[admin-service] corriendo en puerto ${PORT}`));

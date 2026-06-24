const express = require('express');

const app = express();
const PORT = process.env.PORT || 3001;

const rates = {
  compra: 3.72,
  venta: 3.78,
  moneda: 'USD',
  actualizadoEn: new Date().toISOString(),
};

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'exchange-rate-service' }));

app.get('/rates', (req, res) => {
  res.json({
    ...rates,
    actualizadoEn: new Date().toISOString(),
  });
});

app.get('/rates/history', (req, res) => {
  const history = Array.from({ length: 7 }, (_, i) => ({
    fecha: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
    compra: +(3.70 + Math.random() * 0.05).toFixed(3),
    venta: +(3.76 + Math.random() * 0.05).toFixed(3),
  }));
  res.json(history);
});

app.listen(PORT, () => {
  console.log(`[exchange-rate-service] corriendo en puerto ${PORT}`);
});

#!/bin/bash

echo ""
echo "======================================================"
echo "  FLOCI — Estado de NATS JetStream"
echo "======================================================"
echo ""

NATS_BOX=$(kubectl get pod -n messaging -l app.kubernetes.io/component=nats-box -o jsonpath='{.items[0].metadata.name}' 2>/dev/null)

if [ -z "$NATS_BOX" ]; then
  echo "ERROR: No se encontró el pod nats-box"
  exit 1
fi

SERVER="nats://nats.messaging.svc.cluster.local:4222"

echo "--- Streams ---"
kubectl exec -n messaging "$NATS_BOX" -- \
  nats stream list --server "$SERVER" 2>/dev/null || echo "(sin streams)"

echo ""
echo "--- Detalle del stream ORDERS ---"
kubectl exec -n messaging "$NATS_BOX" -- \
  nats stream info ORDERS --server "$SERVER" 2>/dev/null || echo "(stream ORDERS no existe)"

echo ""
echo "--- Consumers del stream ORDERS ---"
kubectl exec -n messaging "$NATS_BOX" -- \
  nats consumer list ORDERS --server "$SERVER" 2>/dev/null || echo "(sin consumers)"

echo ""
echo "--- Detalle del consumer notification-svc ---"
kubectl exec -n messaging "$NATS_BOX" -- \
  nats consumer info ORDERS notification-svc --server "$SERVER" 2>/dev/null || echo "(consumer no existe)"

echo ""
echo "--- Mensajes almacenados (hasta 10) ---"
# Obtener el número de mensajes en el stream
MSG_COUNT=$(kubectl exec -n messaging "$NATS_BOX" -- \
  nats stream info ORDERS --json --server "$SERVER" 2>/dev/null | \
  python3 -c "import json,sys; d=json.load(sys.stdin); print(d['state']['messages'])" 2>/dev/null || echo "0")

echo "Total de mensajes en el stream: $MSG_COUNT"
echo ""

SHOW=$(( MSG_COUNT < 10 ? MSG_COUNT : 10 ))
for seq in $(seq 1 $SHOW); do
  echo "  ── Mensaje seq:$seq ──"
  kubectl exec -n messaging "$NATS_BOX" -- \
    nats stream get ORDERS "$seq" --server "$SERVER" 2>/dev/null | \
    grep -E "Subject|Time|Data|Size" || true
  echo ""
done

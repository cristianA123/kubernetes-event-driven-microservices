#!/bin/bash
set -e

echo ""
echo "======================================================"
echo "  FLOCI — Deploy de microservicios con Helm"
echo "======================================================"
echo ""

NATS_URL="nats://nats.messaging.svc.cluster.local:4222"

echo "[1/3] Desplegando exchange-rate-service..."
helm upgrade --install exchange-rate-service charts/microservice \
  --namespace kambista \
  --set name=exchange-rate-service \
  --set image.repository=kambista/exchange-rate-service \
  --set image.tag=latest \
  --set image.pullPolicy=Never \
  --set port=3001

echo ""
echo "[2/3] Desplegando order-service..."
helm upgrade --install order-service charts/microservice \
  --namespace kambista \
  --set name=order-service \
  --set image.repository=kambista/order-service \
  --set image.tag=latest \
  --set image.pullPolicy=Never \
  --set port=3002 \
  --set "env[0].name=NATS_URL" \
  --set "env[0].value=$NATS_URL"

echo ""
echo "[3/3] Desplegando notification-service..."
helm upgrade --install notification-service charts/microservice \
  --namespace kambista \
  --set name=notification-service \
  --set image.repository=kambista/notification-service \
  --set image.tag=latest \
  --set image.pullPolicy=Never \
  --set port=3003 \
  --set "env[0].name=NATS_URL" \
  --set "env[0].value=$NATS_URL"

echo ""
echo "======================================================"
echo "  Deploy completo. Verificando pods..."
echo "======================================================"
echo ""
kubectl get pods -n kambista
echo ""
kubectl get pods -n messaging
echo ""
echo "Para exponer un servicio localmente:"
echo "  kubectl port-forward svc/order-service 3002:3002 -n kambista"
echo ""

#!/bin/bash
set -e

SERVICE=$1

if [ -z "$SERVICE" ]; then
  echo "Uso: ./scripts/redeploy.sh <nombre-servicio>"
  echo ""
  echo "Servicios disponibles:"
  ls services/
  exit 1
fi

if [ ! -d "services/$SERVICE" ]; then
  echo "Error: no existe services/$SERVICE"
  exit 1
fi

echo ""
echo "🔄 Redeployando $SERVICE..."
echo ""

echo "[1/3] Apuntando Docker a minikube..."
eval $(minikube docker-env --profile=floci-cluster)

echo "[2/3] Construyendo imagen kambista/$SERVICE:latest..."
docker build -t kambista/$SERVICE:latest services/$SERVICE/ -q
echo "      imagen construida OK"

echo "[3/3] Reiniciando pod en Kubernetes..."
kubectl rollout restart deployment/$SERVICE -n kambista
kubectl rollout status deployment/$SERVICE -n kambista --timeout=60s

echo ""
echo "✓ $SERVICE actualizado. Logs recientes:"
echo "─────────────────────────────────────"
kubectl logs deployment/$SERVICE -n kambista --tail=10
echo ""

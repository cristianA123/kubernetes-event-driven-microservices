#!/bin/bash
set -e

echo ""
echo "======================================================"
echo "  FLOCI — Setup del clúster local con minikube"
echo "======================================================"
echo ""

# 1. Arrancar minikube
echo "[1/5] Arrancando minikube..."
minikube start \
  --cpus=2 \
  --memory=4096 \
  --driver=docker \
  --nodes=1 \
  --profile=floci-cluster

echo ""
echo "[2/5] Creando namespaces..."
kubectl create namespace kambista   --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace messaging  --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "[3/5] Agregando repositorio Helm de NATS..."
helm repo add nats https://nats-io.github.io/k8s/helm/charts/ 2>/dev/null || true
helm repo update

echo ""
echo "[4/5] Instalando NATS con JetStream en namespace messaging..."
helm upgrade --install nats nats/nats \
  --namespace messaging \
  --values charts/nats/values.yaml \
  --wait \
  --timeout 120s

echo ""
echo "[5/5] Verificando que NATS esté listo..."
kubectl rollout status deployment/nats -n messaging --timeout=90s || \
kubectl rollout status statefulset/nats -n messaging --timeout=90s || true

echo ""
echo "======================================================"
echo "  Clúster listo. Próximo paso: ejecutar build-images.sh"
echo "======================================================"
echo ""
echo "  NATS interno:  nats://nats.messaging.svc.cluster.local:4222"
echo ""

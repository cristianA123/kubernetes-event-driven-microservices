#!/bin/bash
set -e

echo ""
echo "======================================================"
echo "  FLOCI — Build de imágenes Docker dentro de minikube"
echo "======================================================"
echo ""

# Apuntar Docker al daemon de minikube para que las imágenes queden
# disponibles dentro del clúster sin necesidad de un registry externo
eval $(minikube docker-env --profile=floci-cluster)

SERVICES=("exchange-rate-service" "order-service" "notification-service")

for SERVICE in "${SERVICES[@]}"; do
  echo "[build] $SERVICE..."
  docker build -t "kambista/$SERVICE:latest" "services/$SERVICE/"
  echo "[ok]    kambista/$SERVICE:latest"
done

echo ""
echo "Imágenes disponibles en minikube:"
docker images | grep kambista
echo ""
echo "Próximo paso: ejecutar deploy-services.sh"
echo ""

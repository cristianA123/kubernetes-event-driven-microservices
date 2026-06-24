# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es este repositorio

Infraestructura local que simula un entorno GKE (Google Kubernetes Engine) usando minikube. Contiene tres microservicios Node.js orientados al dominio de Kambista (casa de cambio PEN/USD) y toda la configuración para correrlos en Kubernetes con NATS JetStream como bus de mensajería.

**Perfil minikube:** `floci-cluster`
**Namespaces:** `kambista` (microservicios), `messaging` (NATS)

## Comandos esenciales

### Ciclo completo desde cero

```bash
# 1. Arrancar el clúster e instalar NATS
./scripts/setup-cluster.sh

# 2. Construir imágenes Docker dentro de minikube (necesario antes de cualquier deploy)
./scripts/build-images.sh

# 3. Desplegar los tres microservicios
./scripts/deploy-services.sh
```

### Flujo de trabajo al modificar un servicio

```bash
# Apuntar Docker al daemon interno de minikube, SIEMPRE antes de hacer build
eval $(minikube docker-env --profile=floci-cluster)

# Reconstruir la imagen del servicio modificado
docker build -t kambista/<nombre-servicio>:latest services/<nombre-servicio>/

# Forzar redeploy del pod (Kubernetes detecta la imagen nueva)
kubectl rollout restart deployment/<nombre-servicio> -n kambista

# Verificar que el pod levantó correctamente
kubectl rollout status deployment/<nombre-servicio> -n kambista
```

### Exponer servicios localmente (port-forward)

Cada servicio vive dentro del clúster; para accederlos desde el navegador o Postman se necesita port-forward en terminales separadas:

```bash
kubectl port-forward svc/exchange-rate-service 3001:3001 -n kambista
kubectl port-forward svc/order-service         3002:3002 -n kambista
kubectl port-forward svc/notification-service  3003:3003 -n kambista
```

### Observabilidad

```bash
# Logs en tiempo real de un servicio
kubectl logs -f deployment/<nombre-servicio> -n kambista

# Estado de NATS JetStream: streams, consumers y mensajes
./scripts/nats-status.sh

# Resumen del clúster
kubectl get pods,services -A
```

## Arquitectura

```
POST /orders
  → order-service (puerto 3002)
    → crea stream ORDERS en JetStream (idempotente al arrancar)
    → publica en orders.created
      → notification-service (puerto 3003)
          consumer durable "notification-svc" — garantiza entrega aunque el pod se reinicie
```

Los tres servicios comparten el mismo Helm chart base (`charts/microservice`). Cada uno se instala pasando sus propios valores por `--set` en `deploy-services.sh`. El chart hardcodea el namespace `kambista`; si se cambia el namespace hay que editar `charts/microservice/templates/deployment.yaml` y `service.yaml`.

Los microservicios arrancan sin NATS y siguen respondiendo HTTP; la mensajería es opcional para no bloquear el health check.

## Servicios y endpoints

| Servicio | Puerto | Endpoints |
|---|---|---|
| `exchange-rate-service` | 3001 | `GET /rates`, `GET /rates/history`, `GET /health` |
| `order-service` | 3002 | `POST /orders`, `GET /orders`, `GET /orders/:id`, `GET /health` |
| `notification-service` | 3003 | `GET /notifications`, `GET /health` |

## Agregar un nuevo microservicio

1. Crear `services/<nombre>/src/index.js` y `services/<nombre>/package.json` siguiendo el patrón de los existentes (express + `/health`).
2. Crear `services/<nombre>/Dockerfile` (igual a los existentes, ajustando el puerto y el `EXPOSE`).
3. Agregar el bloque `helm upgrade --install` correspondiente en `scripts/deploy-services.sh`.
4. No hace falta crear un chart nuevo — se reutiliza `charts/microservice` con distintos `--set`.

## Variables de entorno clave

| Variable | Valor en clúster | Default local |
|---|---|---|
| `NATS_URL` | `nats://nats.messaging.svc.cluster.local:4222` | `nats://localhost:4222` |
| `PORT` | definido en el chart via `--set port=XXXX` | varía por servicio |

## Postman

El archivo `floci-kambista.postman_collection.json` en la raíz se importa directamente en Postman (`Import → File`). Asume que los tres port-forwards están activos.

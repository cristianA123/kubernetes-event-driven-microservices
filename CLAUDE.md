# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es este repositorio

Infraestructura local que simula un entorno GKE (Google Kubernetes Engine) usando minikube. Contiene cuatro microservicios Node.js orientados al dominio de Kambista (casa de cambio PEN/USD) y toda la configuración para correrlos en Kubernetes con NATS JetStream como bus de mensajería.

**Perfil minikube:** `floci-cluster`
**Namespaces:** `kambista` (microservicios), `messaging` (NATS)

## Comandos esenciales

### Ciclo completo desde cero

```bash
# 1. Arrancar el clúster e instalar NATS
./scripts/setup-cluster.sh

# 2. Construir imágenes Docker dentro de minikube (necesario antes de cualquier deploy)
./scripts/build-images.sh

# 3. Desplegar los cuatro microservicios
./scripts/deploy-services.sh

# 4. Aplicar el Ingress (balanceador de carga)
kubectl apply -f k8s/ingress.yaml

# 5. Levantar el tunnel para acceder por localhost (dejar corriendo en terminal separada)
sudo minikube tunnel --profile=floci-cluster
```

### Redeploy rápido al modificar un servicio

```bash
# Rebuilddea la imagen y reinicia el pod en un solo comando
./scripts/redeploy.sh <nombre-servicio>

# Ejemplos:
./scripts/redeploy.sh order-service
./scripts/redeploy.sh notification-service
```

### Acceso a los servicios

Con el Ingress y el tunnel activos, todos los servicios responden por un solo punto de entrada. El puerto lo asigna minikube dinámicamente (ver con `kubectl get ingress -n kambista`):

```
http://127.0.0.1:<puerto>/orders
http://127.0.0.1:<puerto>/rates
http://127.0.0.1:<puerto>/notifications
http://127.0.0.1:<puerto>/admin
```

Si se necesita acceso directo por puerto (sin Ingress), usar port-forward:

```bash
kubectl port-forward svc/exchange-rate-service 3001:3001 -n kambista
kubectl port-forward svc/order-service         3002:3002 -n kambista
kubectl port-forward svc/notification-service  3003:3003 -n kambista
kubectl port-forward svc/admin-service         3000:3000 -n kambista
```

### NATS JetStream — inspección desde terminal

Para inspeccionar streams y consumers hay que entrar al pod nats-box (el CLI de NATS ya está instalado ahí):

```bash
kubectl exec -it nats-box-<hash> -n messaging -- sh
# dentro del pod:
nats stream list --server nats://nats.messaging.svc.cluster.local:4222
nats consumer info ORDERS notification-svc --server nats://nats.messaging.svc.cluster.local:4222
nats stream get ORDERS <seq> --server nats://nats.messaging.svc.cluster.local:4222
```

Alternativa — port-forward del puerto 4222 y usar el CLI desde la Mac:

```bash
kubectl port-forward svc/nats 4222:4222 -n messaging
nats stream list --server nats://localhost:4222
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
            consumer durable "notification-svc"

POST /orders2
  → order-service
    → publica en CRISTIAN.creado
      → notification-service
            consumer durable "CRISTIAN-EMPLEADO"
```

**Ingress (nginx)** — punto de entrada único que rutea por path:
```
/rates         → exchange-rate-service:3001
/orders        → order-service:3002
/notifications → notification-service:3003
/admin         → admin-service:3000
```

Los cuatro servicios comparten el mismo Helm chart base (`charts/microservice`). El chart hardcodea el namespace `kambista`; si se cambia hay que editar `charts/microservice/templates/deployment.yaml` y `service.yaml`.

Los microservicios arrancan sin NATS y siguen respondiendo HTTP; la conexión a NATS tiene reintentos automáticos (10 intentos, 3s de espera entre cada uno) para tolerar la condición de carrera al arrancar.

Las notificaciones se almacenan en un array en memoria — se pierden si el pod se reinicia. El paso siguiente natural es persistirlas en una base de datos.

## Servicios y endpoints

| Servicio | Puerto | Endpoints |
|---|---|---|
| `exchange-rate-service` | 3001 | `GET /rates`, `GET /rates/history`, `GET /health` |
| `order-service` | 3002 | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders2`, `GET /health` |
| `notification-service` | 3003 | `GET /notifications`, `GET /health` |
| `admin-service` | 3000 | `GET /` (panel NATS), `GET /api/nats`, `GET /health` |

## Streams y consumers NATS JetStream

| Stream | Subject | Consumer | Servicio que consume |
|---|---|---|---|
| `ORDERS` | `orders.*` | `notification-svc` | notification-service |
| `CRISTIAN` | `CRISTIAN.*` | `CRISTIAN-EMPLEADO` | notification-service |

Cada stream retiene mensajes 24 horas con máximo 10.000 mensajes. Los consumers son durables — si el pod se cae, al volver recibe los mensajes que se perdió.

## Agregar un nuevo microservicio

1. Crear `services/<nombre>/src/index.js` y `services/<nombre>/package.json` siguiendo el patrón de los existentes (express + `/health`).
2. Crear `services/<nombre>/Dockerfile` (igual a los existentes, ajustando el puerto y el `EXPOSE`).
3. Agregar el bloque `helm upgrade --install` correspondiente en `scripts/deploy-services.sh`.
4. Agregar la ruta en `k8s/ingress.yaml` y aplicar con `kubectl apply -f k8s/ingress.yaml`.
5. No hace falta crear un chart nuevo — se reutiliza `charts/microservice` con distintos `--set`.

## Variables de entorno clave

| Variable | Valor en clúster | Default local |
|---|---|---|
| `NATS_URL` | `nats://nats.messaging.svc.cluster.local:4222` | `nats://localhost:4222` |
| `NATS_MONITOR_URL` | `http://nats-headless.messaging.svc.cluster.local:8222` | — |
| `PORT` | definido en el chart via `--set port=XXXX` | varía por servicio |

## Postman

El archivo `floci-kambista.postman_collection.json` en la raíz se importa directamente en Postman (`Import → File`). Tiene requests para los cuatro servicios. Puede usarse con port-forwards o apuntando al Ingress.

# Self-Healing Cloud Application Platform

A self-healing Node.js application deployed using Docker on AWS EC2.  
The system automatically recovers from failures, detects restart storms, exposes health endpoints, and provides a live operational dashboard.

## Dashboard Preview

<img src="screenshots/dashboard.png" alt="Dashboard" width="550">


---

## Architecture Overview

Client  
→ Node.js Application  
→ Docker (restart policy + health-aware recovery)  
→ AWS EC2  
→ CloudWatch (metrics & alerts)

---

## Key Features

- Self-healing using Docker restart policies
- Failure classification (exception, OOM, unknown)
- Restart storm protection (circuit breaker)
- Health and status endpoints
- Live operational dashboard
- CloudWatch monitoring & alerts

---

## Endpoints

| Endpoint | Description |
|--------|-------------|
| `/health` | Health check (returns degraded when unstable) |
| `/status` | Runtime status & metadata |
| `/crash?type=exception` | Simulated exception crash |
| `/crash?type=oom` | Simulated memory crash |
| `/dashboard` | Live operational dashboard |

---

## Docker Image

The application is available as a public Docker image:

```bash
docker pull sujal1250/self-healing-cloud-app:latest

```

## Run Locally (Docker)

```bash
git clone https://github.com/sujal0820/self-healing-cloud-application
cd self-healing-cloud-application

docker build -t self-healing-app .

docker run -d \
  --name self-healing-node-app \
  --restart=always \
  -p 3000:3000 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  self-healing-app

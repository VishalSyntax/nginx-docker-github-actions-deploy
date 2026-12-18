# E-Governance Citizen Grievance & Property Tax Portal

A production-ready, multi-tier web application deployed on AWS with a fully automated CI/CD pipeline — built as a DevOps portfolio project.

![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat&logo=mysql&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-009639?style=flat&logo=nginx&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat&logo=github-actions&logoColor=white)
![AWS EC2](https://img.shields.io/badge/AWS_EC2-FF9900?style=flat&logo=amazon-aws&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS_S3-569A31?style=flat&logo=amazon-s3&logoColor=white)

---

## Architecture Overview

```
Internet
    │
    ▼
[ AWS EC2 - Ubuntu ]
    │
    ├── UFW Firewall (Port 22, 80 only)
    │
    ▼
[ Nginx Reverse Proxy :80 ]
    │
    ▼
[ Docker Network: egov-net ]
    │
    ├── portal-web (Node.js :3000) ──► portal-db (MySQL 8.0)
    │         │
    │         └── /health endpoint
    │
    ▼
[ GitHub Actions CI/CD ]
    ├── Build & Push → Docker Hub
    └── SSH Deploy → EC2

[ AWS S3 ] ◄── Daily MySQL Backup (Bash + Cron + IAM Role)
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Application | Node.js, Express.js |
| Database | MySQL 8.0 |
| Containerization | Docker, Docker Compose |
| Reverse Proxy | Nginx |
| Cloud | AWS EC2 (t2.micro), AWS S3 |
| CI/CD | GitHub Actions |
| Registry | Docker Hub |
| Security | UFW Firewall, IAM Roles, non-root containers |

---

## Project Structure

```
nginx-docker-github-actions-deploy/
├── app/
│   ├── Dockerfile          # node:20-alpine, non-root user
│   ├── package.json        # express, mysql2, dotenv
│   └── server.js           # Express app, DB retry, /health endpoint
├── nginx/
│   └── egov-portal.conf    # Nginx reverse proxy config
├── scripts/
│   └── backup_db_to_s3.sh  # Automated MySQL → S3 backup
├── .github/
│   └── workflows/
│       └── deploy.yml      # GitHub Actions CI/CD pipeline
├── docker-compose.yml      # Local / dev environment
├── docker-compose.prod.yml # Production (pulls from Docker Hub)
├── .env.example            # Environment variable template
└── README.md
```

---

## Day-by-Day Build

### Day 1 — Containerized Application
- Built a multi-tier Node.js + MySQL application
- Express server with DB connection retry logic
- Auto-creates database schema on startup
- `/health` JSON endpoint for Docker healthchecks and CI smoke tests
- `node:20-alpine` Dockerfile running as non-root `node` user
- Docker Compose with custom bridge network `egov-net`
- MySQL healthcheck validates actual user connectivity before app starts

### Day 2 — AWS EC2, UFW & Nginx *(in progress)*
- Launch AWS Free Tier EC2 (Ubuntu, t2.micro, ap-south-1)
- Security Group: Port 22 (SSH) and Port 80 (HTTP) only
- UFW firewall hardening on the instance
- Nginx reverse proxy: Port 80 → `127.0.0.1:3000`
- Port 3000 bound to localhost — never exposed externally

### Day 3 — GitHub Actions CI/CD Pipeline *(in progress)*
- On push to `main`: build Docker image → push to Docker Hub
- SSH into EC2 → pull latest image → `docker compose up -d`
- Smoke test: `curl -f http://localhost/health || exit 1`
- Zero-downtime rolling deploy with `--remove-orphans`

### Day 4 — Automated S3 Backups & IAM Role *(in progress)*
- IAM Role attached to EC2 — no hardcoded AWS credentials
- Bash script: `mysqldump` → gzip → `aws s3 cp`
- Daily cron job at 2:00 AM
- Private S3 bucket with versioning

---

## Local Setup

**Prerequisites:** Docker Desktop, Git

```bash
# 1. Clone the repo
git clone https://github.com/VishalSyntax/nginx-docker-github-actions-deploy.git
cd nginx-docker-github-actions-deploy

# 2. Create your .env file
cp .env.example .env

# 3. Start the stack
docker compose up --build -d

# 4. Verify
curl http://localhost:3000/health
# {"status":"UP","database":"CONNECTED"}
```

Open `http://localhost:3000` in your browser.

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DB_HOST` | MySQL container hostname | `portal-db` |
| `DB_USER` | MySQL app user | `egov_user` |
| `DB_PASSWORD` | MySQL app password | `egov_pass` |
| `DB_NAME` | Database name | `egov_portal` |
| `MYSQL_ROOT_PASSWORD` | MySQL root password | `root_secret` |

> ⚠️ Never commit `.env` — it is git-ignored. Use `.env.example` as the template.

---

## Key DevOps Concepts Demonstrated

- **Multi-container orchestration** with Docker Compose and health-dependent startup
- **Security hardening** — non-root containers, localhost-only port binding, UFW firewall, Security Groups
- **Infrastructure as Code** — all config in version-controlled files, no manual server steps
- **CI/CD automation** — every `git push` to `main` triggers a full build → test → deploy cycle
- **Secrets management** — environment variables via `.env` locally, GitHub Secrets in CI/CD, IAM Roles on EC2
- **Observability** — structured `/health` endpoint used across Docker, Nginx, and GitHub Actions
- **Cost efficiency** — AWS Free Tier (t2.micro + 15GB gp3), EC2 stopped when idle

---

## Screenshots

| | |
|---|---|
| ![Day 1 - Portal UI](docs/screenshots/00-day1-portal-ui.png) | ![Day 1 - Health Check](docs/screenshots/00-day1-health-check.png) |
| Day 1 — Live Portal | Day 1 — Health Endpoint |
| ![Day 2 - EC2 & Nginx](docs/screenshots/01-ec2-security-group.png) | ![Day 2 - Live on Port 80](docs/screenshots/02-live-portal-nginx.png) |
| Day 2 — EC2 Security Group | Day 2 — Live via Nginx Port 80 |
| ![Day 3 - GitHub Actions](docs/screenshots/04-github-actions-pipeline.png) | ![Day 4 - S3 Backup](docs/screenshots/05-s3-automated-backup.png) |
| Day 3 — CI/CD Pipeline | Day 4 — S3 Automated Backup |

---

## Author

**Vishal** — DevOps Engineer  
[GitHub](https://github.com/VishalSyntax) · [LinkedIn](linkedin.com/in/vishal0x)

---


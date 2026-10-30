# DHRUVA – Production Deployment & Operations Guide

**Application**: DHRUVA (AICTE Security Deposit & FDR Portal, SIH26265)  
**Technology Stack**: Next.js 15, React 19, TypeScript 5, Tailwind CSS 3, PostgreSQL 16  
**Date**: October 2026  

---

## 1. System Requirements

- **Node.js**: `v20.x` or `v22.x` LTS
- **Package Manager**: `npm v10+`
- **Database**: PostgreSQL 16 (or embedded PGlite for self-contained demonstration)
- **RAM**: Minimum 2 GB (4 GB recommended for production builds)
- **Disk**: 1 GB available space

---

## 2. Environment Configuration

Create or update `.env` in the project root:

```env
# Application Environment
NODE_ENV=production
PORT=3000

# Demonstration & Benchmark Mode
# Set to 'true' to allow automatic seeding of the standard SIH demonstration dataset
DEMO_MODE=true

# Database Configuration (Optional for standard PostgreSQL)
# If omitted, DHRUVA automatically initializes persistent embedded PostgreSQL in .data/pglite/
# DATABASE_URL=postgresql://dhruva_admin:secure_password@localhost:5432/dhruva_db

# Scheduled Background Automation Secret
CRON_SECRET=aicte_statutory_cron_secret_key_2026

# External Bank Adapter Configuration (Stubs)
BANK_API_BASE_URL=https://api.mockbank.internal
BANK_API_KEY=
BANK_API_SECRET=
```

---

## 3. Step-by-Step Installation & Startup

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Execute Test Suite & Quality Gate
Verify that all unit, state machine, and database security tests pass:
```bash
npm run gate:fast
```

### Step 3: Compile Production Build
```bash
npm run build
```

### Step 4: Launch Production Server
```bash
npm run start
```
The application will listen on `http://localhost:3000`.

---

## 4. Docker Containerization Setup

### Dockerfile
```dockerfile
# Multi-stage production Dockerfile
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/db ./db
COPY --from=builder /app/.env ./.env

EXPOSE 3000
CMD ["npm", "run", "start"]
```

### Build & Run Container
```bash
docker build -t aicte-dhruva-portal:v1.0 .
docker run -p 3000:3000 --name dhruva-app aicte-dhruva-portal:v1.0
```

---

## 5. Reverse Proxy Configuration (Nginx)

```nginx
server {
    listen 80;
    server_name dhruva.aicte-india.org;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name dhruva.aicte-india.org;

    ssl_certificate /etc/letsencrypt/live/dhruva.aicte-india.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dhruva.aicte-india.org/privkey.pem;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:;" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```


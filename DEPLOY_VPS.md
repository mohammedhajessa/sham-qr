# SmartAttend VPS Deployment (Ubuntu, systemd + nginx)

This guide deploys project from:

- Repo path: `/home/shamqr/sham-qr`
- Backend: Node + Express + Prisma (SQLite)
- Frontend: Vite static build served by nginx
- Process manager: `systemd`

---

## 1) SSH to VPS

```bash
ssh root@139.59.142.200
```

---

## 2) Create deploy user (one time)

If user `shamqr` already exists, skip this section.

```bash
adduser shamqr
usermod -aG sudo shamqr
```

---

## 3) Install system packages

```bash
apt update && apt upgrade -y
apt install -y curl git nginx ufw
```

Install Node.js 20 LTS:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
node -v
npm -v
```

---

## 4) Prepare project directory

```bash
mkdir -p /home/shamqr
chown -R shamqr:shamqr /home/shamqr
```

If repo is not cloned yet:

```bash
sudo -u shamqr -H bash -lc "cd /home/shamqr && git clone <YOUR_GIT_REPO_URL> sham-qr"
```

If repo already exists, update it:

```bash
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr && git pull"
```

---

## 5) Backend production env

Create backend env file:

```bash
sudo -u shamqr -H bash -lc "cp /home/shamqr/sham-qr/backend/.env.production.example /home/shamqr/sham-qr/backend/.env"
```

Edit it:

```bash
nano /home/shamqr/sham-qr/backend/.env
```

Set these important values:

- `NODE_ENV=production`
- `DATABASE_URL="file:./prisma/dev.db"`
- Strong `JWT_ACCESS_SECRET`
- Strong `JWT_REFRESH_SECRET`
- `CORS_ORIGIN="http://YOUR_DOMAIN_OR_IP"` (or `https://yourdomain.com` if SSL)

Generate strong secrets quickly:

```bash
openssl rand -base64 48
openssl rand -base64 48
```

---

## 6) Frontend production env

```bash
sudo -u shamqr -H bash -lc "cp /home/shamqr/sham-qr/web/.env.production.example /home/shamqr/sham-qr/web/.env.production"
```

`VITE_API_URL=/api` is already correct for nginx reverse proxy.

---

## 7) Install dependencies and build

Backend:

```bash
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr/backend && npm install && npm run db:generate && npx prisma db push && npm run db:seed && npm run build"
```

Frontend:

```bash
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr/web && npm install && npm run build"
```

---

## 8) Install systemd service for backend

Copy service file:

```bash
cp /home/shamqr/sham-qr/deploy/backend.service /etc/systemd/system/smartattend-backend.service
```

Reload and start:

```bash
systemctl daemon-reload
systemctl enable smartattend-backend
systemctl restart smartattend-backend
systemctl status smartattend-backend --no-pager
```

Live logs:

```bash
journalctl -u smartattend-backend -f
```

---

## 9) Configure nginx

Copy nginx config:

```bash
cp /home/shamqr/sham-qr/deploy/nginx.smartattend.conf /etc/nginx/sites-available/smartattend
```

Edit domain/IP:

```bash
nano /etc/nginx/sites-available/smartattend
```

Replace:

- `server_name YOUR_DOMAIN_OR_IP;`

Enable site and reload nginx:

```bash
ln -sf /etc/nginx/sites-available/smartattend /etc/nginx/sites-enabled/smartattend
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
systemctl status nginx --no-pager
```

---

## 10) Open firewall

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
ufw status
```

---

## 11) Test deployment

Backend health through nginx:

```bash
curl -I http://YOUR_DOMAIN_OR_IP/health
curl -I http://YOUR_DOMAIN_OR_IP
```

You should get successful HTTP responses.

---

## 12) Optional SSL (recommended for production)

Install certbot:

```bash
apt install -y certbot python3-certbot-nginx
```

Issue cert (domain required, not raw IP):

```bash
certbot --nginx -d yourdomain.com -d www.yourdomain.com
nginx -t && systemctl reload nginx
```

After SSL, update backend CORS:

```bash
nano /home/shamqr/sham-qr/backend/.env
```

Set:

- `CORS_ORIGIN="https://yourdomain.com"`

Restart backend:

```bash
systemctl restart smartattend-backend
```

---

## 13) Daily update / redeploy commands

```bash
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr && git pull"
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr/backend && npm install && npm run db:generate && npx prisma db push && npm run build"
sudo -u shamqr -H bash -lc "cd /home/shamqr/sham-qr/web && npm install && npm run build"
systemctl restart smartattend-backend
systemctl reload nginx
systemctl status smartattend-backend --no-pager
```

---

## 14) Troubleshooting quick commands

Backend logs:

```bash
journalctl -u smartattend-backend -n 200 --no-pager
```

Nginx logs:

```bash
tail -n 200 /var/log/nginx/error.log
tail -n 200 /var/log/nginx/access.log
```

Port checks:

```bash
ss -tulpen | rg ':80|:4000'
```


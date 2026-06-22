# 🏢 Society Management Software (SMS)

A full-stack, multi-tenant Society Management application built with:

- **Backend** — Node.js + Express + Sequelize (MySQL)
- **Frontend** — React + Vite + TailwindCSS
- **Email** — Nodemailer (SMTP / Gmail)

---

## 📋 Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | ≥ 18.x | Use [nvm](https://github.com/nvm-sh/nvm) on Linux |
| npm | ≥ 9.x | Comes with Node |
| MySQL | ≥ 8.0 | MariaDB 10.5+ also works |

---

## 🚀 Quick Start (Windows & Ubuntu — same commands)

### 1. Clone / copy the project

```bash
# On Ubuntu you can use git, or copy the folder via SFTP / SCP
git clone <your-repo-url> SMS
cd SMS
```

### 2. Install dependencies

```bash
# Server
cd server
npm install

# Client (in a new terminal)
cd ../client
npm install
```

### 3. Configure environment

```bash
# Server
cd server
cp .env.example .env   # On Windows: copy .env.example .env
```

Edit `server/.env` with your values:

```env
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_NAME=society_management
DB_USER=root
DB_PASSWORD=your_mysql_password

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d

APP_NAME=Society Management Software
FRONTEND_URL=http://localhost:5173

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your@gmail.com
```

> **Gmail users**: Enable 2FA → generate an **App Password** at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) and use it as `SMTP_PASS`.

### 4. Create the MySQL database

```sql
-- Run in MySQL shell or workbench
CREATE DATABASE IF NOT EXISTS society_management
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Seed demo data

```bash
cd server
npm run seed
```

This creates demo accounts:

| Role | Mobile | Password |
|------|--------|----------|
| Super Admin | 9999999999 | Admin@123 |
| Society Admin | 9876543210 | Admin@123 |
| Members | 9111111111 – 9666666666 | Member@123 |

### 6. Run development servers

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Visit **http://localhost:5173**

---

## 🐧 Ubuntu Production Deployment

### Install Node.js via nvm

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
node -v   # should show v20.x.x
```

### Install MySQL

```bash
sudo apt update
sudo apt install mysql-server -y
sudo mysql_secure_installation
sudo mysql -u root -p
# Then: CREATE DATABASE society_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Install PM2 (process manager)

```bash
npm install -g pm2
```

### Build the frontend

```bash
cd client
npm install
npm run build
# Outputs to client/dist/
```

### Serve static files from Express (optional)

Add this to `server/src/app.js` after the health check route to serve the built frontend:

```js
const path = require('path');
// Serve frontend static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}
```

### Start with PM2

```bash
# From the SMS/ root folder
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup   # follow the instructions it prints
```

### Optional: Nginx reverse proxy

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo apt install nginx -y
sudo nano /etc/nginx/sites-available/sms
# paste config above
sudo ln -s /etc/nginx/sites-available/sms /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 📁 Project Structure

```
SMS/
├── server/
│   ├── src/
│   │   ├── app.js              # Express entry point
│   │   ├── config/database.js  # Sequelize config
│   │   ├── controllers/        # Route handlers
│   │   ├── middleware/         # Auth, error, tenant
│   │   ├── models/             # Sequelize models
│   │   ├── routes/             # Express routers
│   │   ├── seeders/            # Demo data seeder
│   │   └── utils/              # emailService, helpers
│   ├── .env                    # ← create from .env.example
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── pages/              # React pages
│   │   ├── components/         # Reusable components
│   │   ├── services/api.js     # Axios instance
│   │   └── store/              # Redux slices
│   └── vite.config.js
├── ecosystem.config.js         # PM2 config (production)
└── README.md
```

---

## 🛠 npm Scripts

### Server (`cd server`)

| Command | Description |
|---------|-------------|
| `npm start` | Start with Node (production) |
| `npm run dev` | Start with Nodemon (development) |
| `npm run seed` | Seed demo data |

### Client (`cd client`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server (hot reload) |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview production build |

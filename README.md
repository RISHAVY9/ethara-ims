# 📦 Inventory & Order Management System (IMS)

A production-ready full-stack Inventory & Order Management System built with **FastAPI**, **React**, and **PostgreSQL**, fully containerized with **Docker** and deployed on **Railway** (backend) + **Vercel** (frontend).

---

## 🚀 Live Demo

| Service | URL |
|---------|-----|
| 🌐 Frontend | _Add your Vercel URL here_ |
| ⚙️ Backend API | _Add your Railway URL here_ |
| 📖 API Docs | _https://your-railway-url.railway.app/docs_ |
| 🐳 Docker Hub | _https://hub.docker.com/r/YOUR_USERNAME/ims-backend_ |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + React Router |
| Backend | Python 3.11 + FastAPI + SQLAlchemy |
| Database | PostgreSQL 15 |
| Containerization | Docker + Docker Compose |
| CI/CD | GitHub Actions (auto Docker push) |
| Frontend Deploy | Vercel |
| Backend Deploy | Railway |

---

## 📁 Project Structure

```
ethara-ims/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI entry point
│   │   ├── database.py      # SQLAlchemy setup
│   │   ├── models/          # ORM models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── crud/            # Database operations
│   │   └── routers/         # API route handlers
│   ├── Dockerfile
│   ├── .dockerignore
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # Sidebar, Toast, etc.
│   │   ├── pages/           # Dashboard, Products, Customers, Orders
│   │   ├── services/        # API service layer (axios)
│   │   └── App.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vercel.json
├── .github/
│   └── workflows/
│       └── docker-push.yml  # Auto-push to Docker Hub
├── docker-compose.yml
├── railway.json
├── .env.example
└── README.md
```

---

## ⚡ Quick Start (Docker Compose)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/ethara-ims.git
cd ethara-ims
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your preferred credentials
```

### 3. Run the full stack
```bash
docker-compose up --build
```

### 4. Access the application
| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Redoc | http://localhost:8000/redoc |

---

## 🔧 Local Development (Without Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Linux/Mac
# venv\Scripts\activate       # Windows

# Install dependencies
pip install -r requirements.txt

# Set environment variable
export DATABASE_URL="postgresql://ims_user:ims_password@localhost:5432/ims_db"

# Run development server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Set environment variable
echo "VITE_API_URL=http://localhost:8000" > .env.local

# Run development server
npm run dev
# Opens at http://localhost:3000
```

---

## 🐳 Docker Hub

The backend image is automatically built and pushed to Docker Hub on every push to `main`.

### Pull and run manually
```bash
# Pull the image
docker pull YOUR_DOCKERHUB_USERNAME/ims-backend:latest

# Run with PostgreSQL connection
docker run -d \
  -p 8000:8000 \
  -e DATABASE_URL="postgresql://user:password@host:5432/dbname" \
  YOUR_DOCKERHUB_USERNAME/ims-backend:latest
```

### Setup GitHub Actions auto-push

Add these secrets to your GitHub repository (**Settings → Secrets → Actions**):

| Secret | Value |
|--------|-------|
| `DOCKERHUB_USERNAME` | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token ([create here](https://hub.docker.com/settings/security)) |

The workflow at `.github/workflows/docker-push.yml` will then auto-push on every `main` branch push.

---

## ☁️ Deployment Guide

### Backend → Railway

1. Go to [Railway.app](https://railway.app) and create a new project
2. Click **"Deploy from GitHub repo"** → select this repo
3. Railway auto-detects `railway.json` — set the **Root Directory** to `backend/`
4. Add a **PostgreSQL** service to the same Railway project
5. Set environment variables in Railway dashboard:
   ```
   DATABASE_URL=<Railway provides this automatically from the PostgreSQL service>
   ```
6. Deploy → copy the generated Railway URL

### Frontend → Vercel

1. Go to [Vercel.com](https://vercel.com) and import this GitHub repo
2. Set **Root Directory** to `frontend/`
3. Vercel auto-detects Vite — set environment variable:
   ```
   VITE_API_URL=https://your-backend.railway.app
   ```
4. Deploy → get your Vercel URL

---

## 📡 API Reference

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/products` | List all products |
| `POST` | `/products` | Create a product |
| `GET` | `/products/{id}` | Get product by ID |
| `PUT` | `/products/{id}` | Update a product |
| `DELETE` | `/products/{id}` | Delete a product |

**Product fields:**
```json
{
  "name": "Widget Pro",
  "sku": "WGT-001",
  "price": 29.99,
  "quantity": 100,
  "description": "Optional description"
}
```

### Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/customers` | List all customers |
| `POST` | `/customers` | Create a customer |
| `GET` | `/customers/{id}` | Get customer by ID |
| `DELETE` | `/customers/{id}` | Delete a customer |

**Customer fields:**
```json
{
  "full_name": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+1-555-0100"
}
```

### Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/orders` | List all orders |
| `POST` | `/orders` | Create an order |
| `GET` | `/orders/{id}` | Get order by ID |
| `DELETE` | `/orders/{id}` | Cancel/delete an order |

**Order creation payload:**
```json
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 3, "quantity": 5 }
  ],
  "notes": "Urgent delivery"
}
```

---

## ⚙️ Business Rules

| Rule | Behavior |
|------|----------|
| Unique SKU | `409 Conflict` if SKU already exists |
| Unique email | `409 Conflict` if email already exists |
| Non-negative quantity | `422 Unprocessable Entity` for negative values |
| Inventory check | `422` with message if stock is insufficient |
| Auto stock deduction | Stock reduced on order creation |
| Stock restoration | Stock restored on order deletion |
| Auto total calculation | `total = Σ(unit_price × quantity)` |

---

## 🏗 Database Schema

```
products
  id, name, sku (unique), price, quantity, description, created_at, updated_at

customers
  id, full_name, email (unique), phone, created_at

orders
  id, customer_id (FK), status, total_amount, notes, created_at

order_items
  id, order_id (FK, cascade), product_id (FK), quantity, unit_price
```

---

## 📋 Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | ✅ | - | PostgreSQL connection string |
| `POSTGRES_USER` | Docker only | `ims_user` | DB username |
| `POSTGRES_PASSWORD` | Docker only | - | DB password |
| `POSTGRES_DB` | Docker only | `ims_db` | DB name |
| `VITE_API_URL` | ✅ Frontend | `http://localhost:8000` | Backend API URL |

---

## 📜 License

MIT © 2026

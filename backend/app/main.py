"""
app/main.py
-----------
Application entry point for the Inventory & Order Management System API.

Startup sequence
----------------
1. All models are imported so SQLAlchemy is aware of their table definitions.
2. `Base.metadata.create_all(engine)` creates any missing tables at startup
   (safe to call on an already-migrated database – it only creates NEW tables).
3. CORS middleware is added to allow any origin (suitable for containerised
   deployments behind a reverse proxy that handles origin restriction).
4. All domain routers are mounted.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.routers import products, customers, orders

# ── Import all models so they register with Base.metadata ─────────────────────
import app.models  # noqa: F401  (side-effect import – do not remove)

# ── Create missing DB tables ───────────────────────────────────────────────────
# In production you would typically run Alembic migrations instead, but this
# auto-create call ensures the app works out-of-the-box for development and
# simple deployments.
Base.metadata.create_all(bind=engine)

# ── Application instance ───────────────────────────────────────────────────────
app = FastAPI(
    title="Inventory & Order Management System API",
    description=(
        "Production-ready IMS API built with FastAPI and SQLAlchemy.\n\n"
        "## Features\n"
        "- **Products** – manage your inventory catalogue and stock levels\n"
        "- **Customers** – register and manage customer records\n"
        "- **Orders** – place orders with automatic stock deduction and price snapshotting\n"
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS Middleware ────────────────────────────────────────────────────────────
# allow_origins=["*"] is appropriate when the service sits behind a gateway /
# reverse proxy that enforces origin restrictions at the network level.
# Tighten this in production if the API is exposed directly to the internet.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)


# ── Health & Root endpoints ────────────────────────────────────────────────────

@app.get("/", tags=["Health"], summary="API root")
def root() -> dict:
    """Return a simple liveness message and API version."""
    return {"message": "IMS API is running", "version": "1.0.0"}


@app.get("/health", tags=["Health"], summary="Health check")
def health_check() -> dict:
    """
    Lightweight health-check endpoint used by load balancers and container
    orchestrators (e.g. Docker HEALTHCHECK, Kubernetes liveness probe).
    """
    return {"status": "healthy"}

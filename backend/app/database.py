"""
database.py
-----------
SQLAlchemy database configuration for the IMS application.

Reads DATABASE_URL from the environment (with a sensible default for local
development) and exposes:
  - `engine`        – the SQLAlchemy engine
  - `SessionLocal`  – the session factory
  - `Base`          – the declarative base all models inherit from
  - `get_db()`      – FastAPI dependency that yields a DB session and
                      ensures it is closed after every request
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

# Load .env file when present (useful for local development)
load_dotenv()

# ─── Database URL ──────────────────────────────────────────────────────────────
# Override via the DATABASE_URL environment variable in production.
DATABASE_URL: str = os.getenv(
    "DATABASE_URL",
    "postgresql://ims_user:ims_password@localhost:5432/ims_db",
)

# ─── Engine ────────────────────────────────────────────────────────────────────
# pool_pre_ping=True ensures stale connections are detected and recycled
# automatically, which is important for long-running services.
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)

# ─── Session Factory ───────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)

# ─── Declarative Base ──────────────────────────────────────────────────────────
# All ORM models inherit from this base class so that
# Base.metadata.create_all() can discover and create their tables.
Base = declarative_base()


# ─── FastAPI Dependency ────────────────────────────────────────────────────────
def get_db():
    """
    Yield a SQLAlchemy database session for a single request and close it
    afterwards.  Use as a FastAPI dependency:

        @router.get("/items")
        def list_items(db: Session = Depends(get_db)):
            ...
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

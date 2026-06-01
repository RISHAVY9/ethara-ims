"""
models/customer.py
------------------
SQLAlchemy ORM model for the `customers` table.

Fields
------
id          – surrogate primary key
full_name   – customer's full name (required)
email       – unique, indexed email address (required)
phone       – optional phone number
created_at  – timestamp of record creation (UTC)
"""

from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship

from app.database import Base


def _utcnow() -> datetime:
    """Return the current UTC time (timezone-aware)."""
    return datetime.now(timezone.utc)


class Customer(Base):
    __tablename__ = "customers"

    # ── Primary Key ────────────────────────────────────────────────────────────
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # ── Core Fields ────────────────────────────────────────────────────────────
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(50), nullable=True)

    # ── Timestamps ─────────────────────────────────────────────────────────────
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    # ── Relationships ──────────────────────────────────────────────────────────
    # back_populates is declared on the Order side as "customer"
    orders = relationship(
        "Order",
        back_populates="customer",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Customer id={self.id} email={self.email!r}>"

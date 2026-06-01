"""
models/product.py
-----------------
SQLAlchemy ORM model for the `products` table.

Fields
------
id          – surrogate primary key
name        – human-readable product name (required)
sku         – Stock Keeping Unit; must be unique across all products (indexed)
price       – unit selling price in the system currency (must be > 0)
quantity    – current stock level (defaults to 0)
description – optional free-text description
created_at  – timestamp of record creation (UTC)
updated_at  – timestamp of last update (UTC); updated automatically
"""

from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Float, Text, DateTime
from sqlalchemy.orm import relationship

from app.database import Base


def _utcnow() -> datetime:
    """Return the current UTC time (timezone-aware)."""
    return datetime.now(timezone.utc)


class Product(Base):
    __tablename__ = "products"

    # ── Primary Key ────────────────────────────────────────────────────────────
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # ── Core Fields ────────────────────────────────────────────────────────────
    name = Column(String(255), nullable=False)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    price = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    description = Column(Text, nullable=True)

    # ── Timestamps ─────────────────────────────────────────────────────────────
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
        nullable=False,
    )

    # ── Relationships ──────────────────────────────────────────────────────────
    # back_populates is declared on the OrderItem side as "product"
    order_items = relationship(
        "OrderItem",
        back_populates="product",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Product id={self.id} sku={self.sku!r} name={self.name!r}>"

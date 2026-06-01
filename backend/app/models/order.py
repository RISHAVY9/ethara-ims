"""
models/order.py
---------------
SQLAlchemy ORM models for orders and their line items.

Order
-----
id            – surrogate primary key
customer_id   – FK → customers.id (required)
status        – lifecycle state: 'pending' | 'confirmed' | 'cancelled'
total_amount  – computed sum of all line-item totals (kept denormalised for
                fast reads)
notes         – optional free-text annotation
created_at    – timestamp of record creation (UTC)

OrderItem
---------
id          – surrogate primary key
order_id    – FK → orders.id (cascade-delete so items disappear with order)
product_id  – FK → products.id
quantity    – number of units ordered (required)
unit_price  – price snapshot at the moment the order was placed (required)
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    DateTime,
    ForeignKey,
)
from sqlalchemy.orm import relationship

from app.database import Base


def _utcnow() -> datetime:
    """Return the current UTC time (timezone-aware)."""
    return datetime.now(timezone.utc)


class Order(Base):
    __tablename__ = "orders"

    # ── Primary Key ────────────────────────────────────────────────────────────
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # ── Foreign Keys ───────────────────────────────────────────────────────────
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # ── Core Fields ────────────────────────────────────────────────────────────
    status = Column(String(20), nullable=False, default="pending")
    total_amount = Column(Float, nullable=False, default=0.0)
    notes = Column(Text, nullable=True)

    # ── Timestamps ─────────────────────────────────────────────────────────────
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    # ── Relationships ──────────────────────────────────────────────────────────
    customer = relationship(
        "Customer",
        back_populates="orders",
        lazy="select",
    )
    order_items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Order id={self.id} status={self.status!r} total={self.total_amount}>"


class OrderItem(Base):
    __tablename__ = "order_items"

    # ── Primary Key ────────────────────────────────────────────────────────────
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # ── Foreign Keys ───────────────────────────────────────────────────────────
    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id = Column(
        Integer,
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # ── Core Fields ────────────────────────────────────────────────────────────
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)

    # ── Relationships ──────────────────────────────────────────────────────────
    order = relationship(
        "Order",
        back_populates="order_items",
        lazy="select",
    )
    product = relationship(
        "Product",
        back_populates="order_items",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<OrderItem id={self.id} order_id={self.order_id} "
            f"product_id={self.product_id} qty={self.quantity}>"
        )

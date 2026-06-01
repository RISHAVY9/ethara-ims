"""
schemas/order.py
----------------
Pydantic v2 schemas for the Order resource and its nested line items.

OrderItemCreate   – one line item in an order creation payload
OrderItemResponse – serialised line item returned to the client
OrderCreate       – full order creation payload (with embedded items list)
OrderResponse     – full order representation returned to the client
"""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ─── Order Item ────────────────────────────────────────────────────────────────

class OrderItemCreate(BaseModel):
    """A single line item submitted as part of order creation."""

    product_id: int = Field(
        ...,
        description="ID of the product to order",
        examples=[1],
    )
    quantity: int = Field(
        ...,
        gt=0,
        description="Number of units to order (must be > 0)",
        examples=[3],
    )


class OrderItemResponse(BaseModel):
    """Serialised line item as returned by the API."""

    id: int = Field(..., description="Unique surrogate primary key")
    order_id: int = Field(..., description="FK to the parent order")
    product_id: int = Field(..., description="FK to the ordered product")
    quantity: int = Field(..., description="Number of units ordered")
    unit_price: float = Field(
        ...,
        description="Price per unit at the time of order",
    )
    # Convenience denormalised field – populated in the router/CRUD layer
    product_name: Optional[str] = Field(
        default=None,
        description="Name of the ordered product (denormalised for convenience)",
    )

    model_config = ConfigDict(from_attributes=True)


# ─── Order ─────────────────────────────────────────────────────────────────────

class OrderCreate(BaseModel):
    """Payload accepted when creating a new order."""

    customer_id: int = Field(
        ...,
        description="ID of the customer placing the order",
        examples=[1],
    )
    items: List[OrderItemCreate] = Field(
        ...,
        min_length=1,
        description="Line items (at least one item required)",
    )
    notes: Optional[str] = Field(
        default=None,
        description="Optional free-text notes for this order",
        examples=["Please deliver before noon"],
    )


class OrderResponse(BaseModel):
    """Full order representation returned to the client."""

    id: int = Field(..., description="Unique surrogate primary key")
    customer_id: int = Field(..., description="FK to the ordering customer")
    status: str = Field(
        ...,
        description="Order lifecycle state: pending | confirmed | cancelled",
    )
    total_amount: float = Field(
        ...,
        description="Sum of all line-item totals",
    )
    notes: Optional[str] = Field(default=None, description="Free-text order notes")
    created_at: datetime = Field(..., description="UTC timestamp of order creation")

    # Nested representations
    items: List[OrderItemResponse] = Field(
        default_factory=list,
        description="Line items belonging to this order",
    )
    # Convenience denormalised field – populated from the customer relationship
    customer_name: Optional[str] = Field(
        default=None,
        description="Full name of the customer (denormalised for convenience)",
    )

    model_config = ConfigDict(from_attributes=True)

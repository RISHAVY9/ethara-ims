"""
schemas/product.py
------------------
Pydantic v2 schemas for the Product resource.

ProductBase      – shared fields used by create & response schemas
ProductCreate    – payload accepted when creating a new product
ProductUpdate    – payload accepted when partially updating a product
                   (all fields are Optional)
ProductResponse  – full product representation returned to the client
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ProductBase(BaseModel):
    """Fields shared by create and response schemas."""

    name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Human-readable product name",
        examples=["Wireless Mouse"],
    )
    sku: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Unique Stock Keeping Unit identifier",
        examples=["WM-001"],
    )
    price: float = Field(
        ...,
        gt=0,
        description="Unit selling price (must be greater than 0)",
        examples=[29.99],
    )
    quantity: int = Field(
        default=0,
        ge=0,
        description="Current stock level (must be >= 0)",
        examples=[150],
    )
    description: Optional[str] = Field(
        default=None,
        description="Optional free-text description",
        examples=["Ergonomic wireless mouse with USB receiver"],
    )


class ProductCreate(ProductBase):
    """Schema used when POST-ing a new product."""

    # Inherits all fields from ProductBase with their validations.
    pass


class ProductUpdate(BaseModel):
    """
    Schema used when PUT-ing an existing product.
    Every field is optional so callers can perform partial updates.
    """

    name: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=255,
        description="Human-readable product name",
    )
    sku: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=100,
        description="Unique Stock Keeping Unit identifier",
    )
    price: Optional[float] = Field(
        default=None,
        gt=0,
        description="Unit selling price (must be greater than 0)",
    )
    quantity: Optional[int] = Field(
        default=None,
        ge=0,
        description="Current stock level (must be >= 0)",
    )
    description: Optional[str] = Field(
        default=None,
        description="Optional free-text description",
    )


class ProductResponse(ProductBase):
    """Full product representation returned to the client."""

    id: int = Field(..., description="Unique surrogate primary key")
    created_at: datetime = Field(..., description="UTC timestamp of creation")
    updated_at: datetime = Field(..., description="UTC timestamp of last update")

    # Enable ORM mode so FastAPI can serialise SQLAlchemy model instances
    model_config = ConfigDict(from_attributes=True)

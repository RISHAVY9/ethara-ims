"""
schemas/customer.py
-------------------
Pydantic v2 schemas for the Customer resource.

CustomerBase     – shared fields
CustomerCreate   – payload accepted on creation
CustomerResponse – full customer representation returned to the client
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class CustomerBase(BaseModel):
    """Fields shared by create and response schemas."""

    full_name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Customer's full legal name",
        examples=["Jane Doe"],
    )
    email: EmailStr = Field(
        ...,
        description="Unique email address (validated format)",
        examples=["jane.doe@example.com"],
    )
    phone: Optional[str] = Field(
        default=None,
        max_length=50,
        description="Optional phone number (any format)",
        examples=["+1-555-0100"],
    )


class CustomerCreate(CustomerBase):
    """Schema used when POST-ing a new customer."""

    # Inherits all fields from CustomerBase with their validations.
    pass


class CustomerResponse(CustomerBase):
    """Full customer representation returned to the client."""

    id: int = Field(..., description="Unique surrogate primary key")
    created_at: datetime = Field(..., description="UTC timestamp of record creation")

    # Enable ORM mode so FastAPI can serialise SQLAlchemy model instances
    model_config = ConfigDict(from_attributes=True)

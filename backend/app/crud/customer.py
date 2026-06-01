"""
crud/customer.py
----------------
Database access functions (CRUD) for the Customer resource.

Business rule violations are surfaced as `fastapi.HTTPException` instances.
"""

from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.schemas.customer import CustomerCreate


# ─── Read ──────────────────────────────────────────────────────────────────────

def get_customers(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> List[Customer]:
    """Return a paginated list of all customers."""
    return db.query(Customer).offset(skip).limit(limit).all()


def get_customer(db: Session, customer_id: int) -> Optional[Customer]:
    """Return a single customer by primary key, or None if not found."""
    return db.query(Customer).filter(Customer.id == customer_id).first()


def get_customer_by_email(db: Session, email: str) -> Optional[Customer]:
    """Return a customer matching the given email, or None if not found."""
    return db.query(Customer).filter(Customer.email == email).first()


# ─── Create ────────────────────────────────────────────────────────────────────

def create_customer(db: Session, customer: CustomerCreate) -> Customer:
    """
    Create and persist a new customer.

    Raises
    ------
    HTTPException 409
        When a customer with the same email address already exists.
    """
    # Guard: email uniqueness
    if get_customer_by_email(db, str(customer.email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A customer with email '{customer.email}' already exists.",
        )

    db_customer = Customer(
        full_name=customer.full_name,
        email=str(customer.email),
        phone=customer.phone,
    )
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer


# ─── Delete ────────────────────────────────────────────────────────────────────

def delete_customer(db: Session, customer_id: int) -> Customer:
    """
    Delete a customer by primary key and return the deleted record.

    Raises
    ------
    HTTPException 404
        When no customer with the given ID exists.
    """
    db_customer = get_customer(db, customer_id)
    if db_customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {customer_id} not found.",
        )

    db.delete(db_customer)
    db.commit()
    return db_customer

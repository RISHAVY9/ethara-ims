"""
routers/customers.py
--------------------
FastAPI router exposing the Customer CRUD API.

Endpoints
---------
POST   /customers/           → 201  Register a new customer
GET    /customers/           → 200  List all customers (paginated)
GET    /customers/{id}       → 200  Retrieve a single customer
DELETE /customers/{id}       → 200  Delete a customer
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.crud import customer as crud_customer
from app.database import get_db
from app.schemas.customer import CustomerCreate, CustomerResponse

router = APIRouter(
    prefix="/customers",
    tags=["Customers"],
)


@router.post(
    "/",
    response_model=CustomerResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new customer",
    description="Create a new customer record. Email address must be unique.",
)
def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db),
) -> CustomerResponse:
    """Create and return a new customer."""
    return crud_customer.create_customer(db=db, customer=customer)


@router.get(
    "/",
    response_model=List[CustomerResponse],
    status_code=status.HTTP_200_OK,
    summary="List all customers",
    description="Retrieve a paginated list of all registered customers.",
)
def list_customers(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> List[CustomerResponse]:
    """Return all customers with optional pagination."""
    return crud_customer.get_customers(db=db, skip=skip, limit=limit)


@router.get(
    "/{customer_id}",
    response_model=CustomerResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a customer by ID",
    description="Retrieve a single customer by their primary key.",
)
def get_customer(
    customer_id: int,
    db: Session = Depends(get_db),
) -> CustomerResponse:
    """Return a single customer or 404 if not found."""
    customer = crud_customer.get_customer(db=db, customer_id=customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {customer_id} not found.",
        )
    return customer


@router.delete(
    "/{customer_id}",
    response_model=CustomerResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a customer",
    description="Permanently remove a customer record.",
)
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db),
) -> CustomerResponse:
    """Delete a customer and return the deleted record."""
    return crud_customer.delete_customer(db=db, customer_id=customer_id)

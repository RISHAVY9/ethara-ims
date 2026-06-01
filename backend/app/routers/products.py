"""
routers/products.py
-------------------
FastAPI router exposing the Product CRUD API.

Endpoints
---------
POST   /products/            → 201  Create a new product
GET    /products/            → 200  List all products (paginated)
GET    /products/{id}        → 200  Retrieve a single product
PUT    /products/{id}        → 200  Update a product (partial)
DELETE /products/{id}        → 200  Delete a product
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.crud import product as crud_product
from app.database import get_db
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter(
    prefix="/products",
    tags=["Products"],
)


@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product",
    description="Register a new product in the inventory. SKU must be unique.",
)
def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db),
) -> ProductResponse:
    """Create and return a new product."""
    return crud_product.create_product(db=db, product=product)


@router.get(
    "/",
    response_model=List[ProductResponse],
    status_code=status.HTTP_200_OK,
    summary="List all products",
    description="Retrieve a paginated list of all products in the inventory.",
)
def list_products(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> List[ProductResponse]:
    """Return all products with optional pagination."""
    return crud_product.get_products(db=db, skip=skip, limit=limit)


@router.get(
    "/{product_id}",
    response_model=ProductResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a product by ID",
    description="Retrieve a single product by its primary key.",
)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
) -> ProductResponse:
    """Return a single product or 404 if not found."""
    product = crud_product.get_product(db=db, product_id=product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found.",
        )
    return product


@router.put(
    "/{product_id}",
    response_model=ProductResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a product",
    description=(
        "Partially update a product. Only the fields provided in the request "
        "body will be changed."
    ),
)
def update_product(
    product_id: int,
    product: ProductUpdate,
    db: Session = Depends(get_db),
) -> ProductResponse:
    """Apply a partial update to an existing product."""
    return crud_product.update_product(db=db, product_id=product_id, product=product)


@router.delete(
    "/{product_id}",
    response_model=ProductResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a product",
    description="Permanently remove a product from the inventory.",
)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
) -> ProductResponse:
    """Delete a product and return the deleted record."""
    return crud_product.delete_product(db=db, product_id=product_id)

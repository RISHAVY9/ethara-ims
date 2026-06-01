"""
crud/product.py
---------------
Database access functions (CRUD) for the Product resource.

All functions accept a SQLAlchemy `Session` as their first argument and are
called from the router layer.  Business rule violations are surfaced as
`fastapi.HTTPException` instances so that the router does not need to inspect
the returned values for error states.
"""

from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


# ─── Read ──────────────────────────────────────────────────────────────────────

def get_products(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> List[Product]:
    """Return a paginated list of all products."""
    return db.query(Product).offset(skip).limit(limit).all()


def get_product(db: Session, product_id: int) -> Optional[Product]:
    """Return a single product by primary key, or None if not found."""
    return db.query(Product).filter(Product.id == product_id).first()


def get_product_by_sku(db: Session, sku: str) -> Optional[Product]:
    """Return a product matching the given SKU, or None if not found."""
    return db.query(Product).filter(Product.sku == sku).first()


# ─── Create ────────────────────────────────────────────────────────────────────

def create_product(db: Session, product: ProductCreate) -> Product:
    """
    Create and persist a new product.

    Raises
    ------
    HTTPException 409
        When a product with the same SKU already exists.
    """
    # Guard: SKU uniqueness
    if get_product_by_sku(db, product.sku):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A product with SKU '{product.sku}' already exists.",
        )

    db_product = Product(
        name=product.name,
        sku=product.sku,
        price=product.price,
        quantity=product.quantity,
        description=product.description,
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


# ─── Update ────────────────────────────────────────────────────────────────────

def update_product(
    db: Session,
    product_id: int,
    product: ProductUpdate,
) -> Product:
    """
    Apply a partial update to an existing product.

    Raises
    ------
    HTTPException 404
        When no product with the given ID exists.
    HTTPException 409
        When the new SKU conflicts with another product's SKU.
    """
    db_product = get_product(db, product_id)
    if db_product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found.",
        )

    # Only validate SKU uniqueness when the caller actually wants to change it
    if product.sku is not None and product.sku != db_product.sku:
        existing = get_product_by_sku(db, product.sku)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A product with SKU '{product.sku}' already exists.",
            )

    # Apply only the fields that were explicitly provided
    update_data = product.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_product, field, value)

    db.commit()
    db.refresh(db_product)
    return db_product


# ─── Delete ────────────────────────────────────────────────────────────────────

def delete_product(db: Session, product_id: int) -> Product:
    """
    Delete a product by primary key and return the deleted record.

    Raises
    ------
    HTTPException 404
        When no product with the given ID exists.
    """
    db_product = get_product(db, product_id)
    if db_product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found.",
        )

    db.delete(db_product)
    db.commit()
    return db_product

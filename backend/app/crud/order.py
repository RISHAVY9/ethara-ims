"""
crud/order.py
-------------
Database access functions (CRUD) for the Order resource.

Key business rules enforced here
---------------------------------
* Customer must exist (404 if not).
* Every ordered product must exist (404 if not).
* Stock must be sufficient for each line item (422 if not).
* `unit_price` is snapshotted from the product at order creation time so that
  future price changes do not alter historical order values.
* Product stock is decremented when an order is created and restored when an
  order is deleted.
* `total_amount` is computed as sum(quantity × unit_price) across all items.
"""

from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate


# ─── Read ──────────────────────────────────────────────────────────────────────

def get_orders(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> List[Order]:
    """
    Return a paginated list of orders with their items and customer eagerly
    loaded to avoid N+1 query problems.
    """
    return (
        db.query(Order)
        .options(
            joinedload(Order.order_items).joinedload(OrderItem.product),
            joinedload(Order.customer),
        )
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_order(db: Session, order_id: int) -> Optional[Order]:
    """
    Return a single order (with items and customer eagerly loaded) by primary
    key, or None if not found.
    """
    return (
        db.query(Order)
        .options(
            joinedload(Order.order_items).joinedload(OrderItem.product),
            joinedload(Order.customer),
        )
        .filter(Order.id == order_id)
        .first()
    )


# ─── Create ────────────────────────────────────────────────────────────────────

def create_order(db: Session, order: OrderCreate) -> Order:
    """
    Create a new order, validate all references and stock levels, snapshot
    unit prices, deduct stock, and compute the total.

    Raises
    ------
    HTTPException 404
        When the customer or any product does not exist.
    HTTPException 422
        When stock is insufficient for any line item.
    """
    # ── 1. Validate customer ──────────────────────────────────────────────────
    customer: Optional[Customer] = (
        db.query(Customer).filter(Customer.id == order.customer_id).first()
    )
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {order.customer_id} not found.",
        )

    # ── 2. Validate products & stock ─────────────────────────────────────────
    # Collect and validate all products up-front so we can give a complete
    # error message before making any writes.
    resolved_items: List[dict] = []
    for item in order.items:
        product: Optional[Product] = (
            db.query(Product).filter(Product.id == item.product_id).first()
        )
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with id {item.product_id} not found.",
            )

        if item.quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Quantity for product '{product.name}' must be greater than 0.",
            )

        if product.quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Insufficient stock for product '{product.name}'. "
                    f"Available: {product.quantity}, Requested: {item.quantity}"
                ),
            )

        resolved_items.append(
            {
                "product": product,
                "quantity": item.quantity,
                "unit_price": product.price,  # snapshot at order time
            }
        )

    # ── 3. Create the Order record ────────────────────────────────────────────
    db_order = Order(
        customer_id=order.customer_id,
        status="pending",
        notes=order.notes,
        total_amount=0.0,  # will be updated below
    )
    db.add(db_order)
    db.flush()  # get db_order.id without committing

    # ── 4. Create OrderItem records & deduct stock ────────────────────────────
    total: float = 0.0
    for resolved in resolved_items:
        product: Product = resolved["product"]
        qty: int = resolved["quantity"]
        unit_price: float = resolved["unit_price"]

        db_item = OrderItem(
            order_id=db_order.id,
            product_id=product.id,
            quantity=qty,
            unit_price=unit_price,
        )
        db.add(db_item)

        # Deduct from stock
        product.quantity -= qty

        total += qty * unit_price

    # ── 5. Persist total and commit ───────────────────────────────────────────
    db_order.total_amount = round(total, 2)
    db.commit()

    # ── 6. Return with relationships loaded ───────────────────────────────────
    return get_order(db, db_order.id)


# ─── Delete ────────────────────────────────────────────────────────────────────

def delete_order(db: Session, order_id: int) -> Order:
    """
    Delete an order and restore product stock levels for each line item.

    Raises
    ------
    HTTPException 404
        When no order with the given ID exists.
    """
    db_order = get_order(db, order_id)
    if db_order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with id {order_id} not found.",
        )

    # Restore stock for each line item before deletion
    for item in db_order.order_items:
        product: Optional[Product] = (
            db.query(Product).filter(Product.id == item.product_id).first()
        )
        if product is not None:
            product.quantity += item.quantity

    db.delete(db_order)
    db.commit()
    return db_order

"""
routers/orders.py
-----------------
FastAPI router exposing the Order API.

Endpoints
---------
POST   /orders/              → 201  Place a new order
GET    /orders/              → 200  List all orders (paginated)
GET    /orders/{id}          → 200  Retrieve a single order with its items
DELETE /orders/{id}          → 200  Cancel/delete an order (restores stock)

Response transformation
-----------------------
The Order model stores customer and product references as foreign keys. To
make the API response more useful for front-end consumers, we denormalise two
convenience fields before returning:

  - `OrderResponse.customer_name`          – from order.customer.full_name
  - `OrderItemResponse.product_name`       – from item.product.name

These are populated in the `_build_order_response()` helper below.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.crud import order as crud_order
from app.database import get_db
from app.models.order import Order
from app.schemas.order import OrderCreate, OrderItemResponse, OrderResponse

router = APIRouter(
    prefix="/orders",
    tags=["Orders"],
)


# ─── Helper ────────────────────────────────────────────────────────────────────

def _build_order_response(order: Order) -> OrderResponse:
    """
    Convert an ORM Order instance into an OrderResponse, injecting the
    denormalised `customer_name` and per-item `product_name` fields.
    """
    items: List[OrderItemResponse] = []
    for item in order.order_items:
        product_name = item.product.name if item.product else None
        items.append(
            OrderItemResponse(
                id=item.id,
                order_id=item.order_id,
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
                product_name=product_name,
            )
        )

    customer_name = order.customer.full_name if order.customer else None

    return OrderResponse(
        id=order.id,
        customer_id=order.customer_id,
        status=order.status,
        total_amount=order.total_amount,
        notes=order.notes,
        created_at=order.created_at,
        items=items,
        customer_name=customer_name,
    )


# ─── Endpoints ─────────────────────────────────────────────────────────────────

@router.post(
    "/",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Place a new order",
    description=(
        "Create a new order for an existing customer. "
        "Validates stock availability and snapshots unit prices at order time. "
        "Stock is decremented automatically."
    ),
)
def create_order(
    order: OrderCreate,
    db: Session = Depends(get_db),
) -> OrderResponse:
    """Place a new order and return the full order with its line items."""
    db_order = crud_order.create_order(db=db, order=order)
    return _build_order_response(db_order)


@router.get(
    "/",
    response_model=List[OrderResponse],
    status_code=status.HTTP_200_OK,
    summary="List all orders",
    description="Retrieve a paginated list of all orders with their items.",
)
def list_orders(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> List[OrderResponse]:
    """Return all orders with optional pagination."""
    orders = crud_order.get_orders(db=db, skip=skip, limit=limit)
    return [_build_order_response(o) for o in orders]


@router.get(
    "/{order_id}",
    response_model=OrderResponse,
    status_code=status.HTTP_200_OK,
    summary="Get an order by ID",
    description="Retrieve a single order (with items and customer info) by its primary key.",
)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
) -> OrderResponse:
    """Return a single order or 404 if not found."""
    order = crud_order.get_order(db=db, order_id=order_id)
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with id {order_id} not found.",
        )
    return _build_order_response(order)


@router.delete(
    "/{order_id}",
    response_model=OrderResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete an order",
    description=(
        "Permanently remove an order. "
        "Stock quantities are automatically restored for each line item."
    ),
)
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
) -> OrderResponse:
    """Delete an order, restore stock, and return the deleted record."""
    db_order = crud_order.delete_order(db=db, order_id=order_id)
    return _build_order_response(db_order)

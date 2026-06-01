"""
models/__init__.py
------------------
Re-exports all ORM models so that a single import of `app.models` is enough
to register every model class with SQLAlchemy's metadata.

Usage
-----
    import app.models          # registers all models
    Base.metadata.create_all(engine)
"""

from app.models.product import Product   # noqa: F401
from app.models.customer import Customer  # noqa: F401
from app.models.order import Order, OrderItem  # noqa: F401

__all__ = ["Product", "Customer", "Order", "OrderItem"]

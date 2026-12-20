from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

OrderStatus = Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]


class CheckoutRequest(BaseModel):
    shipping_address: str = Field(min_length=8, max_length=500)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    product_id: int
    product_name: str
    quantity: int
    unit_price: float


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    store_id: int
    total: float
    status: str
    shipping_address: str
    created_at: datetime | None = None
    items: list[OrderItemOut] = []


class AdminOrderOut(OrderOut):
    customer_name: str | None = None
    customer_email: str | None = None


class StatusUpdate(BaseModel):
    status: OrderStatus


class LowStockItem(BaseModel):
    id: int
    name: str
    stock: int


class StatsOut(BaseModel):
    products: int
    orders: int
    pending_orders: int
    revenue: float
    low_stock: list[LowStockItem]

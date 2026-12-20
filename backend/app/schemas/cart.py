from pydantic import BaseModel, Field

from app.schemas.product import ProductOut


class CartItemSet(BaseModel):
    product_id: int
    quantity: int = Field(ge=0, le=100)  # 0 removes the line


class CartLineOut(BaseModel):
    product: ProductOut
    quantity: int
    line_total: float


class CartOut(BaseModel):
    items: list[CartLineOut]
    subtotal: float
    item_count: int

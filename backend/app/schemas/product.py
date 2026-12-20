from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    store_id: int
    category_id: int | None = None
    name: str = Field(min_length=2, max_length=200)
    description: str = ""
    price: float = Field(gt=0, le=1_000_000)
    image_url: str = Field(default="", max_length=1000)
    stock: int = Field(ge=0, le=1_000_000)


class ProductUpdate(BaseModel):
    category_id: int | None = None
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    price: float | None = Field(default=None, gt=0, le=1_000_000)
    image_url: str | None = Field(default=None, max_length=1000)
    stock: int | None = Field(default=None, ge=0, le=1_000_000)
    is_active: bool | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    store_id: int
    category_id: int | None
    name: str
    description: str
    price: float
    image_url: str
    stock: int
    is_active: bool

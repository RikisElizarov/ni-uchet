from datetime import datetime
from typing import List, Dict
from pydantic import BaseModel, Field

# --- Products ---
class ProductBase(BaseModel):
    sku: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=0)
    price: float = Field(..., ge=0)

class ProductCreate(ProductBase):
    pass

class ProductOut(ProductBase):
    id: int
    class Config:
        from_attributes = True


# --- Clients ---
class ClientCreate(BaseModel):
    name: str = Field(..., min_length=2)

class ClientOut(BaseModel):
    id: int
    name: str
    created_at: datetime
    class Config:
        from_attributes = True


# --- Orders ---
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., ge=1)

class OrderCreate(BaseModel):
    customer: str = Field(..., min_length=1)
    items: List[OrderItemCreate]

class OrderItemOut(BaseModel):
    product_id: int
    quantity: int
    price_at_order: float
    line_total: float
    class Config:
        from_attributes = True

class OrderOut(BaseModel):
    id: int
    customer: str
    status: str
    total_amount: float
    created_at: datetime
    items: List[OrderItemOut]

    created_by_user_id: int
    created_by_username: str

    class Config:
        from_attributes = True

class StatusUpdate(BaseModel):
    status: str


# --- Auth ---
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3)
    password: str = Field(..., min_length=3)

class UserOut(BaseModel):
    id: int
    username: str
    role: str
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenOut(BaseModel):
    token: str
    token_type: str = "x-token"

class MeOut(BaseModel):
    id: int
    username: str
    role: str


# --- Stats / Events ---
class EventOut(BaseModel):
    id: int
    user_id: int
    username: str
    action: str
    entity_type: str
    entity_id: int | None
    details: str
    created_at: datetime

class StatsSummaryOut(BaseModel):
    days: int
    total_events: int
    by_action: Dict[str, int]

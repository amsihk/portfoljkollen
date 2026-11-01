from pydantic import BaseModel
from datetime import datetime
class UserCreate(BaseModel):
    email: str
    password: str

class PortfolioCreate(BaseModel):
    name: str

class HoldingCreate(BaseModel):
    ticker: str
    exchange: str
    shares: int
    average_cost: float


class Holding(BaseModel):
    id: int
    ticker: str
    exchange: str
    shares: int
    average_cost: float

    class Config:
        from_attributes = True

class Portfolio(BaseModel):
    id: int
    name: str
    # A portfolio contains a list of stocks
    holdings: list[Holding] = []

    class Config:
        from_attributes = True

class User(BaseModel):
    id: int
    email: str
    created_at: datetime | None = None 
    portfolios: list[Portfolio] = []

    class Config:
        from_attributes = True
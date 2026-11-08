from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    # The different columns in the table
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    portfolios = relationship("Portfolio", back_populates="owner", cascade="all, delete-orphan")
class Portfolio(Base):
    __tablename__ = "portfolios"

    # The different columns in the table
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="portfolios")
    holdings = relationship("Holding", back_populates="portfolio", cascade="all, delete-orphan")
class Holding(Base):
    __tablename__ = "holdings"

    # The different columns in the table 
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolios.id"), nullable=False)
    ticker = Column(String, ForeignKey("stocks.ticker"), nullable=False)
    exchange = Column(String, nullable=False)
    shares = Column(Integer, nullable=False)
    average_cost = Column(Float, nullable=False)
    stock = relationship("Stock", back_populates="holdings")
    
    portfolio = relationship("Portfolio", back_populates="holdings")

class Stock(Base):
    __tablename__ = "stocks"

    # The different columns in the table
    ticker = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    sector = Column(String, nullable=True)
    industry = Column(String, nullable=True)
    holdings = relationship("Holding", back_populates="stock")
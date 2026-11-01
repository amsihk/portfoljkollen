from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from database import engine, SessionLocal
from sqlalchemy import text
import models
import schemas
import security

app = FastAPI(title="Portföljkollen API")

models.Base.metadata.create_all(bind=engine)

@app.get("/")
def read_root():
    return {"message": "Välkommen till Portföljkollen API! Servern är igång."}

# New endpoint to test the database
@app.get("/test-db")
def test_db_connection():
    try:
        # Try open and run a simple sql test
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "success", "message": "Databasuppkopplingen fungerar perfekt!"}
    except Exception as e:
        return {"status": "error", "message": "Kunde inte ansluta till databasen.", "details": str(e)}
    
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.post("/users/")
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    # 1. Check if email already in database
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="E-postadressen är redan registrerad.")

    # 2. Hash the function via security.py
    hashed_pwd = security.get_password_hash(user.password)
    
    # 3. Create a user with the hashed password
    new_user = models.User(email=user.email, hashed_password=hashed_pwd)
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "message": "Användare skapad!", 
        "user_id": new_user.id, 
        "email": new_user.email
        }

@app.post("/portfolios/")
def create_portfolio(portfolio: schemas.PortfolioCreate, user_id: int, db: Session = Depends(get_db)):
    # 1. Check if user is in database
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Användaren hittades inte.")

    # 2. Create the portfolio and put name and user id    
    new_portfolio = models.Portfolio(name=portfolio.name, user_id=user_id)
    
    # 3. Store in database
    db.add(new_portfolio)
    db.commit()
    db.refresh(new_portfolio)
    
    return {
        "message": "Portfölj skapad!", 
        "portfolio_id": new_portfolio.id, 
        "name": new_portfolio.name,
        "owner_id": new_portfolio.user_id
    }


@app.post("/holdings/")
def create_holding(holding: schemas.HoldingCreate, portfolio_id: int, db: Session = Depends(get_db)):
    # 1. Check if portfolio in database
    portfolio = db.query(models.Portfolio).filter(models.Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portföljen hittades inte.")

    # 2. Create the holding
    new_holding = models.Holding(
        ticker=holding.ticker,
        exchange=holding.exchange,
        shares=holding.shares,
        average_cost=holding.average_cost,
        portfolio_id=portfolio_id
    )
    
    # 3. Store in database
    db.add(new_holding)
    db.commit()
    db.refresh(new_holding)
    
    return {
        "message": "Aktie tillagd i portföljen!", 
        "holding_id": new_holding.id, 
        "ticker": new_holding.ticker
    }

@app.get("/users/{user_id}", response_model=schemas.User)
def get_user_with_portfolios(user_id: int, db: Session = Depends(get_db)):
    # Get the user. SQLAlchemy and Pydantic gets the portfolios and stocks automatically
    user = db.query(models.User).filter(models.User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Användaren hittades inte.")
        
    return user
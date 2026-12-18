from fastapi import FastAPI, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from database import engine, SessionLocal
from sqlalchemy import text, or_
import models
import schemas
import security
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from fastapi.middleware.cors import CORSMiddleware
from analysis.portfolio_analysis import analyze_portfolio
from analysis.insights import generate_insights

from services.market_data import (
    get_historical_prices,
    get_dividend_history,
    slice_price_window,
)
from services.csv_import import parse_portfolio_csv
from analysis.risk_analysis import calculate_risk_metrics, calculate_performance_series
from analysis.correlation import calculate_correlation
from analysis.dividend_analysis import calculate_dividend_analysis
from analysis.scoring import calculate_portfolio_score

import csv
import os
from pathlib import Path
import secrets
import yfinance as yf


app = FastAPI(title="Portföljkollen API")

# Configure allowed CORS origins via ALLOWED_ORIGINS env var (comma-separated)
raw_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in raw_origins.split(",")
    if origin.strip()
]

# Unlocks the "gate" to React (local Vite dev server and production frontend domains)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"], # Allows GET, POST, DELETE etc.
    allow_headers=["*"], # Allows that we send with JWT-tokens in header
)


models.Base.metadata.create_all(bind=engine)

# Core Swedish large-cap stocks guaranteed to exist for the demo portfolio on fresh cloud DBs
CORE_STOCKS = [
    ("INVE-B.ST", "Investor AB Class B", "Finance"),
    ("ATCO-B.ST", "Atlas Copco AB Class B", "Producer manufacturing"),
    ("VOLV-B.ST", "Volvo AB Class B", "Producer manufacturing"),
    ("SHB-A.ST", "Svenska Handelsbanken AB Class A", "Finance"),
    ("SWED-A.ST", "Swedbank AB Class A", "Finance"),
    ("AXFO.ST", "Axfood AB", "Retail trade"),
    ("SSAB-B.ST", "SSAB AB Class B", "Producer manufacturing"),
    ("CIBUS.ST", "Cibus Nordic Real Estate AB", "Finance"),
]


def _seed_stocks_if_empty() -> None:
    """
    Populates the stocks catalog from backend/stocks.csv on first startup
    when connected to a brand-new cloud database (e.g. Neon/Supabase).
    """
    db = SessionLocal()
    try:
        if db.query(models.Stock).count() > 0:
            return

        csv_path = Path(__file__).resolve().parent / "stocks.csv"
        seen_tickers: set[str] = set()

        if csv_path.exists():
            with open(csv_path, mode="r", encoding="utf-8-sig") as f:
                for row in csv.DictReader(f):
                    raw_name = (row.get("name") or "").strip()
                    raw_ticker = (row.get("ticker") or "").strip()
                    raw_sector = (row.get("sector") or "").strip() or None
                    if not raw_ticker or not raw_name:
                        continue
                    clean_ticker = raw_ticker.replace("_", "-")
                    if not clean_ticker.endswith(".ST"):
                        clean_ticker = f"{clean_ticker}.ST"
                    if clean_ticker in seen_tickers:
                        continue
                    seen_tickers.add(clean_ticker)
                    db.add(
                        models.Stock(
                            ticker=clean_ticker,
                            name=raw_name,
                            sector=raw_sector,
                        )
                    )

        # Ensure all core demo large-cap share classes are present
        for ticker, name, sector in CORE_STOCKS:
            if ticker not in seen_tickers:
                seen_tickers.add(ticker)
                db.add(models.Stock(ticker=ticker, name=name, sector=sector))

        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


_seed_stocks_if_empty()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")


@app.get("/")
def read_root():
    return {"message": "Välkommen till Portföljkollen API! Servern är igång."}

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Kunde inte validera uppgifterna",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Unlock the token and read the user-ID
        payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    # Look up and return user from database
    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    return user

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

def ensure_not_demo_user(current_user: models.User) -> None:
    """Blocks write operations when authenticated as the shared read-only demo account."""
    if current_user.email == DEMO_USER_EMAIL:
        raise HTTPException(
            status_code=403,
            detail="Demokontot är skrivskyddat. Skapa ett eget konto för att bygga din egen portfölj.",
        )


@app.post("/portfolios/")
def create_portfolio(
    portfolio: schemas.PortfolioCreate, 
    current_user: models.User = Depends(get_current_user), 
    db: Session = Depends(get_db)):
    ensure_not_demo_user(current_user)
    
    new_portfolio = models.Portfolio(name=portfolio.name, user_id=current_user.id)
    
    db.add(new_portfolio)
    db.commit()
    db.refresh(new_portfolio)
    
    return {
        "message": "Portfölj skapad säkert!", 
        "portfolio_id": new_portfolio.id, 
        "name": new_portfolio.name,
        "owner_id": new_portfolio.user_id
    }


@app.post("/holdings/")
def create_holding(
    holding: schemas.HoldingCreate, 
    portfolio_id: int, 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ensure_not_demo_user(current_user)

    # Check that the portfolio exists AND that the logged in user owns it
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id,
        models.Portfolio.user_id == current_user.id
    ).first()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portföljen hittades inte eller tillhör inte dig.")

    existing_holding = db.query(models.Holding).filter(
        models.Holding.portfolio_id == portfolio_id,
        models.Holding.ticker == holding.ticker
    ).first()

    if existing_holding:
        # Write over the old share amount and old average cost
        existing_holding.shares = holding.shares
        existing_holding.average_cost = holding.average_cost

        db.commit()
        db.refresh(existing_holding)

        return {
            "message": f"Innehavet för {existing_holding.ticker} har uppdaterats!",
            "holding_id": existing_holding.id,
            "ticker": existing_holding.ticker
        }

    else:
        # Make a new row about the stock if it didn't exist earlier
        new_holding = models.Holding(
            ticker=holding.ticker,
            exchange=holding.exchange,
            shares=holding.shares,
            average_cost=holding.average_cost,
            portfolio_id=portfolio_id
        )
        
        db.add(new_holding)
        db.commit()
        db.refresh(new_holding)
        
        return {
            "message": "Aktie tillagd i portföljen!", 
            "holding_id": new_holding.id, 
            "ticker": new_holding.ticker
        }

@app.delete("/holdings/{holding_id}")
def delete_holding(
    holding_id: int, 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ensure_not_demo_user(current_user)

    # 1. Get the holding and check if YOU own it
    holding = db.query(models.Holding).join(models.Portfolio).filter(
        models.Holding.id == holding_id,
        models.Portfolio.user_id == current_user.id
    ).first()

    # 2.If stock doesn't exist or belongs to another user
    if not holding:
        raise HTTPException(status_code=404, detail="Innehavet hittades inte eller tillhör inte dig.")

    # 3. Remove row from database
    db.delete(holding)
    db.commit()

    return {"message": f"Innehavet (ID: {holding_id}) har raderats!"}


@app.post("/portfolios/{portfolio_id}/import-csv")
async def import_portfolio_csv(
    portfolio_id: int,
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Imports Swedish stock holdings into the specified portfolio from an uploaded CSV file
    (compatible with Avanza exports and generic Ticker/Antal/GAV CSV files).
    """
    ensure_not_demo_user(current_user)

    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id,
        models.Portfolio.user_id == current_user.id,
    ).first()

    if not portfolio:
        raise HTTPException(
            status_code=404,
            detail="Portföljen hittades inte eller tillhör inte dig.",
        )

    raw_bytes = await file.read()
    try:
        parsed = parse_portfolio_csv(raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    imported_count = 0
    updated_count = 0
    skipped = list(parsed["skipped"])

    for row in parsed["rows"]:
        # Match against the stocks catalog by normalized ticker first, then by exact name
        stock = (
            db.query(models.Stock)
            .filter(models.Stock.ticker == row["ticker"])
            .first()
        )
        if not stock and row.get("name"):
            stock = (
                db.query(models.Stock)
                .filter(models.Stock.name.ilike(row["name"]))
                .first()
            )

        if not stock:
            skipped.append({
                "label": row.get("name") or row["raw_ticker"],
                "reason": f"Hittades inte i svenska aktielistan ({row['ticker']})",
            })
            continue

        existing_holding = (
            db.query(models.Holding)
            .filter(
                models.Holding.portfolio_id == portfolio_id,
                models.Holding.ticker == stock.ticker,
            )
            .first()
        )

        if existing_holding:
            existing_holding.shares = row["shares"]
            existing_holding.average_cost = row["average_cost"]
            updated_count += 1
        else:
            db.add(
                models.Holding(
                    portfolio_id=portfolio_id,
                    ticker=stock.ticker,
                    exchange="OMXSTO",
                    shares=row["shares"],
                    average_cost=row["average_cost"],
                )
            )
            imported_count += 1

    db.commit()

    return {
        "imported_count": imported_count,
        "updated_count": updated_count,
        "skipped_count": len(skipped),
        "skipped": skipped,
    }

@app.get("/users/me", response_model=schemas.User)
def get_my_user_with_portfolios(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # 1. Find user by email (OAuth2 strict standard calls the field 'username', but we type an email in it)
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    
    # 2. Check if user exists AND if the password matches the hash
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=401, 
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )
        
    # 3. Create the JWT token containing the user's ID
    access_token = security.create_access_token(data={"sub": str(user.id)})
    
    # 4. Return the token in the exact dictionary format that FastAPI requires
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "is_demo": user.email == DEMO_USER_EMAIL,
    }


DEMO_USER_EMAIL = "demo@portfoljkollen.se"
DEMO_PORTFOLIO_NAME = "Demoportfölj – Svenska storbolag"
DEMO_HOLDINGS = [
    {"ticker": "INVE-B.ST", "exchange": "OMXSTO", "shares": 200, "average_cost": 310.0},
    {"ticker": "ATCO-B.ST", "exchange": "OMXSTO", "shares": 450, "average_cost": 152.0},
    {"ticker": "VOLV-B.ST", "exchange": "OMXSTO", "shares": 160, "average_cost": 278.0},
    {"ticker": "SHB-A.ST", "exchange": "OMXSTO", "shares": 400, "average_cost": 122.0},
    {"ticker": "SWED-A.ST", "exchange": "OMXSTO", "shares": 110, "average_cost": 255.0},
    {"ticker": "AXFO.ST", "exchange": "OMXSTO", "shares": 100, "average_cost": 252.0},
    {"ticker": "SSAB-B.ST", "exchange": "OMXSTO", "shares": 280, "average_cost": 70.0},
    {"ticker": "CIBUS.ST", "exchange": "OMXSTO", "shares": 150, "average_cost": 148.0},
]


@app.post("/auth/demo")
def login_demo(db: Session = Depends(get_db)):
    """
    One-click demo authentication. Ensures a seeded demo user and portfolio exist
    (restoring default holdings if emptied) and returns a standard JWT access token.
    """
    # 1. Find or create the dedicated demo user
    demo_user = db.query(models.User).filter(models.User.email == DEMO_USER_EMAIL).first()
    if not demo_user:
        random_password = secrets.token_urlsafe(24)
        demo_user = models.User(
            email=DEMO_USER_EMAIL,
            hashed_password=security.get_password_hash(random_password),
        )
        db.add(demo_user)
        db.commit()
        db.refresh(demo_user)

    # 2. Find or create the default demo portfolio
    demo_portfolio = (
        db.query(models.Portfolio)
        .filter(models.Portfolio.user_id == demo_user.id)
        .first()
    )
    if not demo_portfolio:
        demo_portfolio = models.Portfolio(
            name=DEMO_PORTFOLIO_NAME,
            user_id=demo_user.id,
        )
        db.add(demo_portfolio)
        db.commit()
        db.refresh(demo_portfolio)

    # 3. Seed realistic Swedish large-cap holdings if the portfolio is empty
    existing_count = (
        db.query(models.Holding)
        .filter(models.Holding.portfolio_id == demo_portfolio.id)
        .count()
    )
    if existing_count == 0:
        for item in DEMO_HOLDINGS:
            stock_exists = (
                db.query(models.Stock)
                .filter(models.Stock.ticker == item["ticker"])
                .first()
            )
            if not stock_exists:
                continue
            db.add(
                models.Holding(
                    portfolio_id=demo_portfolio.id,
                    ticker=item["ticker"],
                    exchange=item["exchange"],
                    shares=item["shares"],
                    average_cost=item["average_cost"],
                )
            )
        db.commit()

    # 4. Issue a standard JWT token identical to /login
    access_token = security.create_access_token(data={"sub": str(demo_user.id)})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_demo": True,
    }

@app.get("/stocks/search")
def search_stocks(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """
    Search for stocks in the database by ticker or name.
    Returns a maximum of 10 matching results.
    """
    search_term = f"%{q}%"
    
    # Query the stocks table where the ticker OR the name matches the search term
    results = (
        db.query(models.Stock)
        .filter(
            or_(
                models.Stock.ticker.ilike(search_term),
                models.Stock.name.ilike(search_term)
            )
        )
        .limit(10)
        .all()
    )
    
    return results

@app.get("/portfolios/{portfolio_id}/live")
def get_live_portfolio(
    portfolio_id: int, 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify that the portfolio exists and belongs to the current user
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id,
        models.Portfolio.user_id == current_user.id
    ).first()

    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found or unauthorized access")

    enriched_holdings = []
    total_portfolio_value = 0.0
    total_portfolio_cost = 0.0

    # Iterate through all holdings to fetch live data and calculate metrics
    for holding in portfolio.holdings:
        ticker_obj = yf.Ticker(holding.ticker)
        
        # Fetch the latest price (using fast_info for better performance than .info)
        try:
            current_price = ticker_obj.fast_info['lastPrice']
        except Exception:
            # Fallback to average cost if Yahoo Finance fails to respond
            current_price = holding.average_cost 
        
        # Calculate financial metrics for the individual holding
        market_value = holding.shares * current_price
        total_cost = holding.shares * holding.average_cost
        profit_loss_sek = market_value - total_cost
        
        # Avoid division by zero if average_cost is somehow 0
        if total_cost > 0:
            profit_loss_percent = (profit_loss_sek / total_cost) * 100
        else:
            profit_loss_percent = 0.0

        # Accumulate totals for the entire portfolio
        total_portfolio_value += market_value
        total_portfolio_cost += total_cost

        # Append the calculated data to our list
        enriched_holdings.append({
            "id": holding.id,
            "ticker": holding.ticker,
            "name": holding.stock.name, 
            "shares": holding.shares,
            "average_cost": holding.average_cost,
            "current_price": round(current_price, 2),
            "market_value": round(market_value, 2),
            "profit_loss_sek": round(profit_loss_sek, 2),
            "profit_loss_percent": round(profit_loss_percent, 2)
        })

    # Calculate total portfolio profit and loss percentage
    total_profit_loss_sek = total_portfolio_value - total_portfolio_cost
    if total_portfolio_cost > 0:
        total_profit_loss_percent = (total_profit_loss_sek / total_portfolio_cost) * 100
    else:
        total_profit_loss_percent = 0.0

    # Return the enriched JSON structure directly to React
    return {
        "portfolio_id": portfolio.id,
        "portfolio_name": portfolio.name,
        "total_value": round(total_portfolio_value, 2),
        "total_cost": round(total_portfolio_cost, 2),
        "total_profit_loss_sek": round(total_profit_loss_sek, 2),
        "total_profit_loss_percent": round(total_profit_loss_percent, 2),
        "holdings": enriched_holdings
    }

@app.get("/portfolios/{portfolio_id}/analysis")
def get_portfolio_analysis(
    portfolio_id: int,
    period: str = Query("1y", pattern="^(6mo|1y|3y|5y)$"),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify that the portfolio exists and belongs to the current user
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id,
        models.Portfolio.user_id == current_user.id
    ).first()

    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found or unauthorized access")

    # Package holdings into the clean list of dicts that analyze_portfolio expects
    holdings_data = []
    for holding in portfolio.holdings:
        ticker_obj = yf.Ticker(holding.ticker)
        try:
            current_price = ticker_obj.fast_info["lastPrice"]
        except Exception:
            current_price = holding.average_cost

        market_value = holding.shares * current_price

        holdings_data.append({
            "ticker": holding.ticker,
            "name": holding.stock.name if holding.stock else holding.ticker,
            "shares": holding.shares,
            "current_price": current_price,
            "value": market_value,
            "sector": holding.stock.sector if holding.stock else "Unknown"
        })

    # Run the analysis engine
    analysis = analyze_portfolio(holdings_data)

    # Aggregate market value per ticker for risk weighting
    ticker_values = {}
    for item in holdings_data:
        ticker = item["ticker"]
        ticker_values[ticker] = ticker_values.get(ticker, 0.0) + item["value"]

    # Fetch 5y historical prices once (cached) and slice windows in Pandas (zero duplicate yfinance calls)
    if ticker_values:
        ticker_list = list(ticker_values.keys())
        full_prices_df = get_historical_prices(ticker_list, period="5y")
        prices_df = slice_price_window(full_prices_df, period)

        risk_metrics = calculate_risk_metrics(prices_df, ticker_values)
        performance_data = calculate_performance_series(prices_df, ticker_values)
        correlation_data = calculate_correlation(prices_df, ticker_list)
        dividend_history = get_dividend_history(ticker_list)
        dividend_data = calculate_dividend_analysis(holdings_data, dividend_history)

        # Compute portfolio score from a fixed 3-year baseline so chart period zoom never changes the score
        if period == "3y":
            baseline_risk = risk_metrics
            baseline_perf = performance_data
            baseline_corr = correlation_data
        else:
            baseline_3y_df = slice_price_window(full_prices_df, "3y")
            baseline_risk = calculate_risk_metrics(baseline_3y_df, ticker_values)
            baseline_perf = calculate_performance_series(baseline_3y_df, ticker_values)
            baseline_corr = calculate_correlation(baseline_3y_df, ticker_list)
    else:
        risk_metrics = {
            "volatility": None,
            "beta": None,
            "max_drawdown": None,
            "sharpe_ratio": None,
            "trading_days": 0,
        }
        performance_data = {
            "tickers": [],
            "series": [],
        }
        correlation_data = {
            "tickers": [],
            "matrix": [],
            "high_correlation_pairs": [],
        }
        dividend_data = calculate_dividend_analysis([], {})
        baseline_risk = risk_metrics
        baseline_perf = performance_data
        baseline_corr = correlation_data

    portfolio_score = calculate_portfolio_score(
        analysis,
        risk_metrics=baseline_risk,
        performance_data=baseline_perf,
        correlation_data=baseline_corr,
    )

    insights = generate_insights(
        analysis,
        risk_metrics=risk_metrics,
        correlation_data=correlation_data,
        dividend_data=dividend_data,
    )

    return {
        **analysis,
        "period": period,
        "score": portfolio_score,
        "risk_metrics": risk_metrics,
        "performance": performance_data,
        "correlation": correlation_data,
        "dividends": dividend_data,
        "insights": insights,
    }
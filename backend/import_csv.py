import csv
from sqlalchemy.orm import Session
from database import SessionLocal, engine
import models

models.Base.metadata.create_all(bind=engine)

def import_perfect_csv(filename="stocks.csv"):
    db: Session = SessionLocal()
    seen_tickers = set()
    
    try:
        with open(filename, mode='r', encoding='utf-8-sig') as file:
            reader = csv.DictReader(file)
            added_count = 0
            
            for row in reader:
                raw_name = row.get('name')
                raw_ticker = row.get('ticker')
                raw_sector = row.get('sector')
                
                if not raw_ticker or not raw_name:
                    continue
                    
                # Fix ticker for yfinance

                clean_ticker = raw_ticker.replace("_", "-")
                if not clean_ticker.endswith(".ST"):
                    clean_ticker = f"{clean_ticker}.ST"
                
                # Hoppa över dubbletter
                if clean_ticker in seen_tickers:
                    continue
                    
                seen_tickers.add(clean_ticker)
                
                # Check if it is in database
                existing_stock = db.query(models.Stock).filter(models.Stock.ticker == clean_ticker).first()
                
                if not existing_stock:
                    new_stock = models.Stock(
                        ticker=clean_ticker,
                        name=raw_name,
                        sector=raw_sector 
                    )
                    db.add(new_stock)
                    added_count += 1
            
            db.commit()
            print(f"Snyggt! Importerade {added_count} aktier med perfekta tickers och sektorer.")
            
    except Exception as e:
        print(f"Ett fel uppstod: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("Startar CSV-importen...")
    import_perfect_csv()
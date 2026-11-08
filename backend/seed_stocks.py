from database import SessionLocal
from models import Stock


SWEDISH_STOCKS = [
    {"ticker": "INVE-B.ST", "name": "Investor B"},
    {"ticker": "INVE-A.ST", "name": "Investor A"},
    {"ticker": "VOLV-B.ST", "name": "Volvo B"},
    {"ticker": "SHB-A.ST", "name": "Handelsbanken A"},
    {"ticker": "SEB-A.ST", "name": "SEB A"},
    {"ticker": "SWED-A.ST", "name": "Swedbank A"},
    {"ticker": "ATCO-B.ST", "name": "Atlas Copco B"},
    {"ticker": "HM-B.ST", "name": "Hennes & Mauritz B"},
    {"ticker": "EVO.ST", "name": "Evolution"},
    {"ticker": "SSAB-B.ST", "name": "SSAB B"},
    {"ticker": "SAAB-B.ST", "name": "Saab B"},
    {"ticker": "CIBUS.ST", "name": "Cibus Nordic Real Estate"}
]

def seed_db():

    db = SessionLocal()
    try:
        existing_stocks = db.query(Stock).count()
        if existing_stocks > 0:
            print(f"Databasen har redan {existing_stocks} aktier inlagda i 'stocks'.")
            return

        print("Laddar in aktier i databasen...")
        
      
        for stock_data in SWEDISH_STOCKS:
            new_stock = Stock(
                ticker=stock_data["ticker"],
                name=stock_data["name"]

            )
            db.add(new_stock)
        
        db.commit()
        print(f"Snyggt! {len(SWEDISH_STOCKS)} aktier laddades in.")
        
    except Exception as e:
        db.rollback()
        print(f"Något gick fel vid inläsningen: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
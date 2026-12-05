import time
import yfinance as yf
from sqlalchemy.orm import Session
from database import SessionLocal
import models


def add_missing_b_and_c_shares():
    """
    Finds all Class A stocks (-A.ST) in the database, checks if corresponding
    Class B or Class C tickers exist on Yahoo Finance, and inserts them
    using the same sector as the Class A share.
    """
    db: Session = SessionLocal()

    try:
        # Fetch only Class A stocks from the database
        class_a_stocks = (
            db.query(models.Stock)
            .filter(models.Stock.ticker.like("%-A.ST"))
            .all()
        )

        # Cache all existing tickers in a set for fast duplicate checks
        existing_tickers = {
            row[0] for row in db.query(models.Stock.ticker).all()
        }

        added_count = 0

        for a_stock in class_a_stocks:
            # Strip "-A.ST" to get the base ticker (e.g., "INVE-A.ST" -> "INVE")
            base_ticker = a_stock.ticker[:-5]

            for share_class in ["B", "C"]:
                candidate_ticker = f"{base_ticker}-{share_class}.ST"

                # Skip if this share class is already in the database
                if candidate_ticker in existing_tickers:
                    continue

                try:
                    # Verify the ticker is actively traded by fetching 5 days of history
                    hist = yf.Ticker(candidate_ticker).history(period="5d")

                    if not hist.empty:
                        if "Class A" in a_stock.name:
                            new_name = a_stock.name.replace("Class A", f"Class {share_class}")
                        else:
                            new_name = f"{a_stock.name} Class {share_class}"

                        new_stock = models.Stock(
                            ticker=candidate_ticker,
                            name=new_name,
                            sector=a_stock.sector
                        )
                        db.add(new_stock)
                        existing_tickers.add(candidate_ticker)
                        added_count += 1
                        print(f"Lade till: {new_name} ({candidate_ticker})")

                except Exception as e:
                    print(f"Kunde inte testa {candidate_ticker}: {e}")

                # Short pause to avoid hitting Yahoo Finance rate limits
                time.sleep(0.2)

        db.commit()
        print(f"Klart! Lade till {added_count} saknade B- och C-aktier.")

    except Exception as e:
        print(f"Ett fel uppstod: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("Letar efter saknade B- och C-aktier via yfinance...")
    add_missing_b_and_c_shares()
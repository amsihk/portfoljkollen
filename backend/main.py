from fastapi import FastAPI
from database import engine
from sqlalchemy import text

app = FastAPI(title="Portföljkollen API")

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
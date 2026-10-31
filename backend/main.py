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
    
    return {"message": "Användare skapad!", "user_id": new_user.id, "email": new_user.email}
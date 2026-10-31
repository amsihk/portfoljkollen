import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Download .env file from rootmap
load_dotenv("../.env")


# Get login credentials
DB_USER = os.getenv("POSTGRES_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("POSTGRES_DB", "portfoljkollen")
DB_HOST = "localhost" 
DB_PORT = "5432"

# Build connection to database in Docker
SQLALCHEMY_DATABASE_URL = f"postgresql+psycopg2://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

# Does the physical communication
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# For sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base model
Base = declarative_base()
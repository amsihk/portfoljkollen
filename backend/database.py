import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Load local .env from project root if present (ignored in cloud environments)
root_env = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(root_env)
load_dotenv()

# Prefer a single DATABASE_URL in production (Neon, Supabase, Render, Railway)
raw_database_url = os.getenv("DATABASE_URL")

if raw_database_url:
    # Normalize postgres:// or postgresql:// to SQLAlchemy's psycopg2 dialect
    if raw_database_url.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = raw_database_url.replace(
            "postgres://", "postgresql+psycopg2://", 1
        )
    elif raw_database_url.startswith("postgresql://"):
        SQLALCHEMY_DATABASE_URL = raw_database_url.replace(
            "postgresql://", "postgresql+psycopg2://", 1
        )
    else:
        SQLALCHEMY_DATABASE_URL = raw_database_url
else:
    # Fallback to local Docker PostgreSQL credentials
    DB_USER = os.getenv("POSTGRES_USER", "postgres")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("POSTGRES_DB", "portfoljkollen")
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = os.getenv("DB_PORT", "5432")
    SQLALCHEMY_DATABASE_URL = (
        f"postgresql+psycopg2://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )

# pool_pre_ping prevents stale connection errors on serverless cloud PostgreSQL (e.g. Neon)
engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base model
Base = declarative_base()

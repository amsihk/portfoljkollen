from database import engine, Base
import models

print("Raderar gamla tabeller i PostgreSQL...")
Base.metadata.drop_all(bind=engine)

print("Bygger upp nya tabeller (inklusive stocks)...")
Base.metadata.create_all(bind=engine)

print("Klar! Databasen är återställd med den nya arkitekturen.")
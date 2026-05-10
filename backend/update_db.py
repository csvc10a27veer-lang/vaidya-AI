from dotenv import load_dotenv
import os

# Load environment variables from .env file BEFORE importing engine
load_dotenv()

from database import engine, Base, Prediction
from sqlalchemy import inspect, text

def update_schema():
    inspector = inspect(engine)
    
    # Update predictions table
    columns = [col['name'] for col in inspector.get_columns('predictions')]
    if 'ai_advice' not in columns:
        print("Adding 'ai_advice' column to 'predictions' table...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE predictions ADD COLUMN ai_advice TEXT"))
            conn.commit()
        print("Column 'ai_advice' added successfully.")
    
    if 'medications' not in columns:
        print("Adding 'medications' column to 'predictions' table...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE predictions ADD COLUMN medications TEXT"))
            conn.commit()
        print("Column 'medications' added successfully.")
    
    if 'precautions' not in columns:
        print("Adding 'precautions' column to 'predictions' table...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE predictions ADD COLUMN precautions TEXT"))
            conn.commit()
        print("Column 'precautions' added successfully.")
    
    # Update users table
    user_columns = [col['name'] for col in inspector.get_columns('users')]
    if 'preferred_language' not in user_columns:
        print("Adding 'preferred_language' column to 'users' table...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN preferred_language VARCHAR(20) DEFAULT 'English'"))
            conn.commit()
        print("Column 'preferred_language' added successfully.")

if __name__ == "__main__":
    update_schema()

from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime, timezone
import os

# Database URL
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./vaidyaai.db")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database Models
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(100))
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Profile fields
    age = Column(Integer)
    gender = Column(String(10))
    height = Column(Float)  # in cm
    current_weight = Column(Float)  # in kg
    target_weight = Column(Float)  # in kg
    fitness_level = Column(String(20))  # beginner, intermediate, advanced
    health_conditions = Column(Text)  # JSON string of conditions
    dietary_restrictions = Column(Text)  # JSON string of restrictions
    fitness_goal = Column(String(50))  # weight_loss, muscle_gain, maintenance, etc.
    preferred_language = Column(String(20), default="English")  # English, Hindi, Marathi
    
    # Relationships
    workouts = relationship("WorkoutPlan", back_populates="user", cascade="all, delete-orphan")
    meals = relationship("MealPlan", back_populates="user", cascade="all, delete-orphan")
    progress_entries = relationship("ProgressEntry", back_populates="user", cascade="all, delete-orphan")
    chat_history = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")
    achievements = relationship("Achievement", back_populates="user", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="user", cascade="all, delete-orphan")
    clinical_predictions = relationship("ClinicalPrediction", back_populates="user", cascade="all, delete-orphan")
    growth_records = relationship("GrowthRecord", back_populates="user", cascade="all, delete-orphan")
    conversations = relationship("AIConversation", back_populates="user", cascade="all, delete-orphan")


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200))
    prompt = Column(Text, nullable=False)
    plan_content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_active = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="workouts")


class MealPlan(Base):
    __tablename__ = "meal_plans"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200))
    prompt = Column(Text, nullable=False)
    plan_content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_active = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="meals")


class ProgressEntry(Base):
    __tablename__ = "progress_entries"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    weight = Column(Float)
    body_fat_percentage = Column(Float)
    measurements = Column(Text)  # JSON string of measurements
    notes = Column(Text)
    
    user = relationship("User", back_populates="progress_entries")


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    chat_type = Column(String(50), default="coach")  # coach, meal_plan, workout_plan
    role = Column(String(20), nullable=False)  # user or assistant
    content = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="chat_history")


class Achievement(Base):
    __tablename__ = "achievements"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    achievement_type = Column(String(50), nullable=False)  # workout_streak, weight_milestone, etc.
    title = Column(String(200), nullable=False)
    description = Column(Text)
    points = Column(Integer, default=0)
    charity_contribution = Column(Float, default=0.0)  # in rupees
    unlocked_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="achievements")


class Prediction(Base):
    __tablename__ = "predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Prediction details
    body_part = Column(String(50), nullable=False, default="skin")  # skin, eye, oral, bone, lungs
    predicted_class = Column(String(100), nullable=False)
    predicted_name = Column(String(200), nullable=False)
    confidence = Column(Float, nullable=False)
    priority = Column(String(20), nullable=False)  # critical, high, medium, low
    ai_advice = Column(Text, nullable=True)
    medications = Column(Text, nullable=True)  # Eye disease medications
    precautions = Column(Text, nullable=True)  # Eye disease precautions
    
    # Image details
    image_path = Column(String(500), nullable=False)
    
    # Review details
    status = Column(String(20), default="pending")  # pending, reviewed, dismissed
    review_notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="predictions")


class ClinicalPrediction(Base):
    __tablename__ = "clinical_predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Parameters
    glucose = Column(Float, nullable=True)
    hb_a1c = Column(Float, nullable=True)
    bp_systolic = Column(Integer, nullable=True)
    bp_diastolic = Column(Integer, nullable=True)
    hemoglobin = Column(Float, nullable=True)
    
    # Calculated results
    bmi = Column(Float, nullable=False)
    risks_json = Column(Text, nullable=False)  # JSON string of risks
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="clinical_predictions")


class GrowthRecord(Base):
    __tablename__ = "growth_records"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    age_months = Column(Integer, nullable=False)
    weight_kg = Column(Float, nullable=False)
    height_cm = Column(Float, nullable=False)
    muac_cm = Column(Float, nullable=True)  # Mid-Upper Arm Circumference
    
    # Z-scores (calculated)
    waz = Column(Float, nullable=True)  # Weight-for-age Z-score
    haz = Column(Float, nullable=True)  # Height-for-age Z-score
    whz = Column(Float, nullable=True)  # Weight-for-height Z-score
    
    status = Column(String(50))  # Normal, Stunting, Wasting, Underweight
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="growth_records")


class AIConversation(Base):
    __tablename__ = "ai_conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    session_id = Column(String(100), nullable=False, index=True)
    
    message_type = Column(String(20), nullable=False)  # user or assistant
    message = Column(Text, nullable=False)
    context = Column(Text, nullable=True)  # JSON string with additional context
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    user = relationship("User", back_populates="conversations")


# Database initialization
def init_db():
    """Create all tables"""
    Base.metadata.create_all(bind=engine)


def get_db():
    """Dependency for getting database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

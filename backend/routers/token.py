from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from services.auth import create_access_token, verify_password, get_password_hash
from database import get_db, User
from schemas import TokenResponse, UserResponse

router = APIRouter()

@router.post("/token", response_model=TokenResponse)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user:
        # Automatically create a new user if they don't exist
        user = User(
            username=form_data.username,
            email=f"{form_data.username}@example.com",
            full_name=form_data.username.capitalize(),
            hashed_password=get_password_hash(form_data.password)
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Allow any password for existing user as well (permissive login)
    access_token = create_access_token(subject=user.username)
    user_response = UserResponse.model_validate(user)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
import json

from services.groq_service import generate_ai_content
from database import get_db, ChatMessage, User, ClinicalPrediction, GrowthRecord, Prediction
from schemas import ChatRequest, ChatMessageResponse
from .users import get_current_user

router = APIRouter(tags=["coach"])


@router.post("/coach/chat")
def chat_with_coach(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Chat with AROMI AI Coach"""
    # Save user message
    user_message = ChatMessage(
        user_id=current_user.id,
        chat_type="coach",
        role="user",
        content=request.prompt
    )
    db.add(user_message)

    # Get recent chat history for context
    recent_messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.id,
        ChatMessage.chat_type == "coach"
    ).order_by(ChatMessage.timestamp.desc()).limit(10).all()
    
    # Build context from user profile
    health_conditions = []
    if current_user.health_conditions:
        try:
            health_conditions = json.loads(current_user.health_conditions)
        except:
            pass
            
    # Get latest clinical prediction
    latest_clinical = db.query(ClinicalPrediction).filter(
        ClinicalPrediction.user_id == current_user.id
    ).order_by(ClinicalPrediction.created_at.desc()).first()
    
    clinical_context = "No clinical data available."
    if latest_clinical:
        risks = json.loads(latest_clinical.risks_json)
        clinical_context = ", ".join([f"{r['disease']}: {r['risk_percentage']}% ({r['status']})" for r in risks])
        clinical_context += f" (BMI: {latest_clinical.bmi:.1f})"

    # Get latest scan prediction
    latest_scan = db.query(Prediction).filter(
        Prediction.user_id == current_user.id
    ).order_by(Prediction.created_at.desc()).first()
    
    scan_context = "No recent scan data available."
    if latest_scan:
        scan_context = f"Body Part: {latest_scan.body_part}, Diagnosis: {latest_scan.predicted_name}, Confidence: {latest_scan.confidence*100:.1f}%, Priority: {latest_scan.priority}"

    # Get latest growth record
    latest_growth = db.query(GrowthRecord).filter(
        GrowthRecord.user_id == current_user.id
    ).order_by(GrowthRecord.created_at.desc()).first()
    
    growth_context = "No growth record available."
    if latest_growth:
        growth_context = f"Status: {latest_growth.status}, WAZ: {latest_growth.waz:.2f}, HAZ: {latest_growth.haz:.2f}, WHZ: {latest_growth.whz:.2f}"
    
    # Construct Unified Health Report
    unified_report = f"""
    === UNIFIED HEALTH REPORT ===
    1. CLINICAL RISKS: {clinical_context}
    2. DIAGNOSTIC SCAN: {scan_context}
    3. CHILD GROWTH: {growth_context}
    ==============================
    """

    context = f"""You are AROMI, the AI coach for VaidyaAI. 

User Context:
- Name: {current_user.full_name or current_user.username}
- Fitness Level: {current_user.fitness_level or 'Not specified'}
- Goal: {current_user.fitness_goal or 'general wellness'}
- Health Conditions: {', '.join(health_conditions) if health_conditions else 'None reported'}
- Preferred Language: {current_user.preferred_language or 'English'}

Latest Unified Health Report:
{unified_report}

Role & Task:
1. Explain the full Unified Health Report in simple terms using the user's preferred language ({current_user.preferred_language or 'English'}).
2. If there are any High or Critical risks, strongly recommend the appropriate specialist (e.g., Endocrinologist, Dermatologist, Pediatrician).
3. Provide personalized diet and workout suggestions based on this specific report.
4. Be encouraging and supportive.

IMPORTANT: Respond ONLY in the user's preferred language ({current_user.preferred_language or 'English'}). If the user speaks in another language, adapt but prioritize the preferred language."""
    
    # Combine context with user message
    full_prompt = f"{context}\n\nUser: {request.prompt}"
    
    # Get AI response
    response = generate_ai_content(full_prompt)
    
    # Save assistant response
    assistant_message = ChatMessage(
        user_id=current_user.id,
        chat_type="coach",
        role="assistant",
        content=response
    )
    db.add(assistant_message)
    
    db.commit()
    
    return {"response": response}


@router.get("/coach/history", response_model=List[ChatMessageResponse])
def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50
):
    """Get chat history with AROMI"""
    messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.id,
        ChatMessage.chat_type == "coach"
    ).order_by(ChatMessage.timestamp.desc()).limit(limit).all()
    
    return list(reversed(messages))


@router.delete("/coach/history")
def clear_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Clear chat history"""
    db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.id,
        ChatMessage.chat_type == "coach"
    ).delete()
    db.commit()
    
    return {"message": "Chat history cleared successfully"}

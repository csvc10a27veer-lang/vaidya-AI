from fastapi import APIRouter
from typing import List
from schemas import MedicationRequest, MedicationResponse, MedicationRecommended

router = APIRouter(prefix="/medication", tags=["Medication"])

@router.post("/recommend", response_model=MedicationResponse)
def recommend_medication(request: MedicationRequest):
    # Rule based evaluation
    is_severe = False
    warning_message = None
    
    # 1. Temperature check
    if request.temperature > 102:
        is_severe = True
        warning_message = "High fever detected. Please visit a hospital immediately."
    
    # 2. Duration check
    elif request.duration_days > 7:
        is_severe = True
        warning_message = "Symptoms persisting for more than 7 days. Please consult a doctor."
        
    # 3. Age check
    elif (request.age < 2 or request.age > 65) and request.symptoms:
        is_severe = True
        warning_message = f"Symptoms in vulnerable age group ({request.age} years). Highly recommended to visit a hospital."
        
    if is_severe:
        return MedicationResponse(warning=warning_message, recommendations=[])

    # If not severe, provide recommendations based on symptoms
    recommendations = []
    symptoms = [s.lower() for s in request.symptoms]
    
    medications_db = {
        "mild fever": MedicationRecommended(
            name="Paracetamol 500mg", 
            price="₹15.00", 
            purpose="Reduces fever and mild pain",
            dosage="500mg",
            frequency="Every 6 hours as needed",
            duration="3-5 days"
        ),
        "flu": MedicationRecommended(
            name="Oseltamivir", 
            price="₹120.00", 
            purpose="Antiviral for flu symptoms",
            dosage="75mg",
            frequency="Twice daily",
            duration="5 days"
        ),
        "cold": MedicationRecommended(
            name="Cetirizine / Levocetirizine", 
            price="₹25.00", 
            purpose="Allergy relief for cold symptoms",
            dosage="10mg",
            frequency="Once daily at night",
            duration="5-7 days"
        ),
        "cough": MedicationRecommended(
            name="Benadryl / Dextromethorphan syrup", 
            price="₹85.00", 
            purpose="Cough suppressant",
            dosage="10ml",
            frequency="Three times daily",
            duration="5 days"
        ),
        "diarrhea": MedicationRecommended(
            name="Loperamide 2mg", 
            price="₹20.00", 
            purpose="Controls diarrhea",
            dosage="2mg",
            frequency="After each loose motion",
            duration="Max 2 days"
        ),
        "food poisoning": MedicationRecommended(
            name="ORS & Ciprofloxacin", 
            price="₹45.00", 
            purpose="Rehydration and bacterial infection treatment",
            dosage="500mg (Cipro)",
            frequency="Twice daily (Cipro) + ORS as needed",
            duration="3-5 days"
        ),
        "vomiting": MedicationRecommended(
            name="Ondansetron 4mg", 
            price="₹35.00", 
            purpose="Prevents nausea and vomiting",
            dosage="4mg",
            frequency="Twice daily before food",
            duration="3 days"
        ),
    }
    
    added_meds = set()
    for symptom in symptoms:
        if symptom in medications_db:
            med_name = medications_db[symptom].name
            if med_name not in added_meds:
                recommendations.append(medications_db[symptom])
                added_meds.add(med_name)
    
    # Generic advice if symptoms didn't match perfectly but user didn't hit severe cases
    if not recommendations and symptoms:
        recommendations.append(MedicationRecommended(
            name="Consult Doctor for Specific Meds", 
            price="N/A", 
            purpose="We couldn't precisely match standard OTC meds. Stay hydrated and rest."
        ))

    return MedicationResponse(recommendations=recommendations, warning=None)

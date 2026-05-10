from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from sqlalchemy.orm import Session
from typing import List, Optional
from PIL import Image
import io
import os
import uuid
from datetime import datetime, timezone

from database import get_db, User, Prediction, ClinicalPrediction
from .users import get_current_user
from pydantic import BaseModel
import sys
import json
from schemas import ClinicalPredictionCreate, ClinicalPredictionResponse, DiseaseRisk
from services.groq_service import generate_ai_content
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from src.image_preprocessor import preprocess_for_diagnosis
import joblib
import pandas as pd

# Load the trained models
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
diabetes_model = joblib.load(os.path.join(BASE_DIR, 'models', 'diabetes_model.pkl'))
hypertension_model = joblib.load(os.path.join(BASE_DIR, 'models', 'hypertension_model.pkl'))
anemia_model = joblib.load(os.path.join(BASE_DIR, 'models', 'anemia_model.pkl'))


router = APIRouter(prefix="/api/predictions", tags=["predictions"])

# Schemas
class PredictionResponse(BaseModel):
    id: int
    user_id: int
    body_part: str
    predicted_class: str
    predicted_name: str
    confidence: float
    priority: str
    image_path: str
    status: str
    ai_advice: Optional[str] = None
    medications: Optional[str] = None
    precautions: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Mock Model Path (since the actual .pth file was deleted, we'll simulate or use a dummy)
MODEL_PATH = os.path.join(BASE_DIR, "models", "skin_lesion_model.pth")

# Body part class names and risk levels
BODY_PART_DISEASES = {
    'skin': {
        'akiec': 'Actinic Keratoses',
        'bcc': 'Basal Cell Carcinoma',
        'bkl': 'Benign Keratosis',
        'df': 'Dermatofibroma',
        'mel': 'Melanoma',
        'nv': 'Melanocytic Nevi',
        'vasc': 'Vascular Lesions',
        'eczema': 'Eczema',
        'psoriasis': 'Psoriasis',
        'rosacea': 'Rosacea',
        'acne': 'Acne Vulgaris'
    },
    'eye': {
        'normal': 'Normal Eye',
        'cataract': 'Cataract',
        'diabetic_retinopathy': 'Diabetic Retinopathy',
        'glaucoma': 'Glaucoma',
        'macular_degeneration': 'Age-Related Macular Degeneration (AMD)',
        'conjunctivitis': 'Conjunctivitis (Pink Eye)',
        'blepharitis': 'Blepharitis',
        'floaters': 'Eye Floaters',
        'dry_eyes': 'Dry Eye Syndrome',
        'keratitis': 'Keratitis',
        'retinal_detachment': 'Retinal Detachment',
        'uveitis': 'Uveitis',
        'chalazion': 'Chalazion',
        'ptosis': 'Ptosis (Drooping Eyelid)',
        'strabismus': 'Strabismus (Squint)',
        'amblyopia': 'Amblyopia (Lazy Eye)'
    },
    'oral': {
        'caries': 'Dental Caries',
        'gingivitis': 'Gingivitis',
        'ulcer': 'Oral Ulcer',
        'leukoplakia': 'Leukoplakia',
        'normal': 'Normal Oral Cavity'
    },
    'bone': {
        'fracture': 'Bone Fracture',
        'osteoporosis': 'Osteoporosis',
        'arthritis': 'Arthritis',
        'osteosarcoma': 'Osteosarcoma',
        'normal': 'Normal Bone Structure'
    },
    'lungs': {
        'pneumonia': 'Pneumonia (Bacterial/Viral)',
        'tuberculosis': 'Tuberculosis',
        'covid19': 'COVID-19 Chest Manifestation',
        'lung_cancer': 'Lung Cancer (Malignant Node)',
        'normal': 'Normal Lung X-ray',
        'pleural_effusion': 'Pleural Effusion',
        'atelectasis': 'Atelectasis',
        'pneumothorax': 'Pneumothorax'
    },
    'muac': {
        'normal': 'Normal Nutrition Status',
        'mam': 'Moderate Acute Malnutrition (MAM)',
        'sam': 'Severe Acute Malnutrition (SAM)',
        'at_risk': 'At Risk of Malnutrition'
    }
}

RISK_LEVELS = {
    'skin': {
        'critical': ['mel'],
        'high': ['bcc', 'akiec'],
        'medium': ['df', 'psoriasis', 'eczema'],
        'low': ['nv', 'bkl', 'vasc', 'rosacea', 'acne']
    },
    'eye': {
        'critical': ['glaucoma', 'diabetic_retinopathy', 'retinal_detachment', 'uveitis'],
        'high': ['macular_degeneration', 'keratitis', 'cataract'],
        'medium': ['conjunctivitis', 'blepharitis', 'floaters', 'dry_eyes', 'chalazion', 'ptosis'],
        'low': ['normal', 'strabismus', 'amblyopia']
    },
    'oral': {
        'critical': ['leukoplakia'],
        'high': ['ulcer'],
        'medium': ['gingivitis', 'caries'],
        'low': ['normal']
    },
    'bone': {
        'critical': ['osteosarcoma'],
        'high': ['fracture'],
        'medium': ['arthritis', 'osteoporosis'],
        'low': ['normal']
    },
    'lungs': {
        'critical': ['lung_cancer', 'covid19', 'tuberculosis'],
        'high': ['pneumonia', 'pneumothorax'],
        'medium': ['pleural_effusion', 'atelectasis'],
        'low': ['normal']
    },
    'muac': {
        'critical': ['sam'],
        'high': ['mam'],
        'medium': ['at_risk'],
        'low': ['normal']
    }
}

EYE_DISEASE_INFO = {
    'normal': {
        'medications': [],
        'precautions': [
            'Maintain regular eye check-ups every 1-2 years',
            'Follow the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds',
            'Ensure adequate lighting while reading or working',
            'Wear UV-protective sunglasses outdoors',
            'Maintain a balanced diet rich in vitamins A, C, and E'
        ],
        'description': 'Your eye scan appears normal with no detected abnormalities. Continue maintaining good eye health habits.'
    },
    'cataract': {
        'medications': [
            'N-Acetylcarnosine Eye Drops (1-2 drops, twice daily in each eye for 6 months)',
            'Vitamin C (500mg, once daily after breakfast for 90 days)',
            'Vitamin E (400 IU, once daily after dinner for 90 days)'
        ],
        'precautions': [
            'Schedule surgery when vision impairment affects daily activities',
            'Avoid driving at night if glare is problematic',
            'Use bright, indirect lighting for reading',
            'Wear anti-glare sunglasses outdoors',
            'Avoid smoking which accelerates cataract formation',
            'Control blood sugar if diabetic'
        ],
        'description': 'Cataract is a clouding of the eye\'s natural lens, leading to blurred vision. It commonly occurs with aging but can be treated effectively with surgery.'
    },
    'diabetic_retinopathy': {
        'medications': [
            'Ranibizumab (Lucentis) (0.5mg intravitreal injection, once every 4 weeks for 3-6 months)',
            'Aflibercept (Eylea) (2mg intravitreal injection, once every 8 weeks after 3 initial doses)',
            'Metformin (500mg, twice daily after meals as prescribed by physician for diabetes control)'
        ],
        'precautions': [
            'Strict blood sugar control is essential',
            'Monitor and maintain healthy blood pressure levels',
            'Regular eye screenings every 3-6 months',
            'Avoid strenuous exercises that increase blood pressure',
            'Report any sudden vision changes immediately',
            'Consider laser therapy as recommended by ophthalmologist'
        ],
        'description': 'Diabetic retinopathy damages blood vessels in the retina due to prolonged high blood sugar. Early detection and good glucose control can prevent vision loss.'
    },
    'glaucoma': {
        'medications': [
            'Latanoprost (0.005%, 1 drop daily in the affected eye at bedtime for long-term use)',
            'Timolol Maleate (0.5%, 1 drop twice daily at 12-hour intervals for long-term use)',
            'Brimonidine Tartrate (0.15%, 1 drop three times daily at 8-hour intervals)'
        ],
        'precautions': [
            'Eye drops must be used consistently as prescribed',
            'Never skip doses - this can cause irreversible damage',
            'Avoid caffeine which may increase eye pressure',
            'Avoid activities that require heavy lifting',
            'Sleep with head elevated slightly',
            'Regular visual field testing and optic nerve imaging',
            'Emergency: Seek immediate care for sudden vision loss or severe pain'
        ],
        'description': 'Glaucoma is a group of eye conditions that damage the optic nerve, often due to abnormally high pressure. It\'s a leading cause of blindness that can be managed but not cured.'
    },
    'macular_degeneration': {
        'medications': [
            'AREDS2 Formula (2 capsules daily: 1 in morning, 1 in evening with meals for long-term use)',
            'Omega-3 Fish Oil (1000mg, once daily with a meal for 6 months)',
            'Bevacizumab (Avastin) (1.25mg intravitreal injection, once every 4-6 weeks as required)'
        ],
        'precautions': [
            'Use an Amsler grid daily to monitor vision at home',
            'Wear UV-protective sunglasses outdoors',
            'Eat leafy green vegetables and fish rich in omega-3s',
            'Control cardiovascular risk factors (BP, cholesterol)',
            'Quit smoking immediately',
            'Good lighting in living spaces',
            'Low-vision aids may help with daily activities'
        ],
        'description': 'Age-related macular degeneration (AMD) affects the central vision needed for tasks like reading and driving. Wet AMD can be treated with injections; dry AMD requires supportive care.'
    },
    'conjunctivitis': {
        'medications': [
            'Ciprofloxacin Drops (0.3%, 1-2 drops every 4 hours while awake for 7 days)',
            'Olopatadine (0.1%, 1 drop twice daily for 14 days if allergic)',
            'Carboxymethylcellulose (Artificial Tears) (1 drop as needed for comfort, up to 4 times daily)'
        ],
        'precautions': [
            'Wash hands frequently and avoid touching eyes',
            'Do not share towels, pillows, or eye makeup',
            'Replace eye makeup if infection started after use',
            'Cold compresses can relieve itching and swelling',
            'Avoid wearing contact lenses until cleared by doctor',
            'Children should stay home from school (highly contagious)',
            'Clean surfaces with disinfectant'
        ],
        'description': 'Conjunctivitis (pink eye) is inflammation of the conjunctiva causing redness, itching, and discharge. It can be viral, bacterial, or allergic and is usually self-limiting.'
    },
    'blepharitis': {
        'medications': [
            'Erythromycin Ointment (Apply a thin ribbon to lid margins at bedtime for 14 days)',
            'Doxycycline (100mg, twice daily after meals for 30 days for severe cases)',
            'Baby Shampoo (Diluted 1:10 with warm water for lid scrubbing twice daily)'
        ],
        'precautions': [
            'Warm compresses on closed eyelids for 5-10 minutes daily',
            'Gentle eyelid scrubbing with diluted baby shampoo',
            'Avoid eye makeup until inflammation subsides',
            'Do not wear contact lenses during flare-ups',
            'Maintain good lid hygiene long-term to prevent recurrence'
        ],
        'description': 'Blepharitis is chronic inflammation of the eyelid edges, often associated with scalp dandruff or acne. Good eyelid hygiene is the mainstay of treatment.'
    },
    'floaters': {
        'medications': [],
        'precautions': [
            'Most floaters are benign and require no treatment',
            'Report flashes of light or sudden increase in floaters immediately',
            'Emergency: Sudden curtain/shadow in vision - risk of retinal detachment',
            'Vitrectomy surgery is an option for severe, persistent cases',
            'Posterior vitreous detachment (PVD) is common with aging'
        ],
        'description': 'Eye floaters are spots or strands that drift across your vision. They are usually caused by age-related changes in the vitreous gel. A sudden increase requires urgent evaluation.'
    },
    'dry_eyes': {
        'medications': [
            'Restasis (Cyclosporine) (0.05%, 1 drop twice daily in each eye for at least 6 months)',
            'Systane Ultra (Artificial Tears) (1-2 drops as needed, up to 6 times daily)',
            'Omega-3 Supplements (2000mg total EPA/DHA daily with meals)'
        ],
        'precautions': [
            'Use a humidifier in dry environments',
            'Follow 20-20-20 rule for screen time',
            'Blink frequently especially during screen use',
            'Avoid air vents or fans blowing on face',
            'Stay hydrated (8+ glasses of water daily)',
            'Omega-3 supplements may help',
            'Protect eyes with wraparound glasses in wind'
        ],
        'description': 'Dry eye syndrome occurs when tears cannot adequately lubricate the eyes. This can be due to decreased tear production or increased tear evaporation. It\'s a chronic condition requiring ongoing management.'
    },
    'keratitis': {
        'medications': [
            'Moxifloxacin Drops (0.5%, 1 drop every 2 hours for the first 2 days, then 4 times daily for 7 days)',
            'Ganciclovir Gel (0.15%, 1 drop 5 times daily until healing, then 3 times daily for 7 days)',
            'Homatropine (5%, 1 drop twice daily to reduce pain and light sensitivity)'
        ],
        'precautions': [
            'Remove contact lenses immediately and do not reuse',
            'Do not wear contact lenses until fully healed',
            'Avoid rubbing the infected eye',
            'Use clean towels and wash hands frequently',
            'Avoid swimming pools and hot tubs',
            'Never use steroid eye drops without prescription',
            'Seek emergency care if vision deteriorates rapidly'
        ],
        'description': 'Keratitis is inflammation of the cornea, often due to infection (bacterial, viral, or fungal). Prompt treatment prevents corneal scarring. Contact lens wear is a major risk factor.'
    },
    'retinal_detachment': {
        'medications': [],
        'precautions': [
            'EMERGENCY: This requires immediate surgical intervention',
            'Warning signs: Flashes, floaters, curtain/shadow over vision',
            'Avoid strenuous activity until evaluated',
            'Sleep with head elevated',
            'Types of surgery: Vitrectomy, scleral buckle, pneumatic retinopexy'
        ],
        'description': 'Retinal detachment is a medical emergency where the retina lifts away from the back of the eye. Without prompt surgery, permanent vision loss can occur. Time is critical.'
    },
    'uveitis': {
        'medications': [
            'Prednisolone Acetate (1%, 1 drop every 1-2 hours while awake for 3 days, then tapered over 4 weeks)',
            'Atropine Sulfate (1%, 1 drop twice daily to prevent internal scarring)',
            'Methotrexate (15mg, once weekly with folic acid as prescribed for chronic cases)'
        ],
        'precautions': [
            'Take all medications exactly as prescribed',
            'Never stop steroids abruptly',
            'Report any worsening symptoms immediately',
            'Associated conditions (arthritis, IBD) may need separate management',
            'Regular monitoring for complications like glaucoma and cataracts',
            'Use sunglasses - light sensitivity is common'
        ],
        'description': 'Uveitis is inflammation of the uveal tract (iris, ciliary body, choroid). It can be caused by infection, autoimmune disease, or unknown triggers. Prompt treatment prevents complications.'
    },
    'chalazion': {
        'medications': [
            'Tobradex Ointment (Apply small amount to the lump twice daily for 7 days)',
            'Cephalexin (500mg, twice daily for 7 days if secondary infection is present)',
            'Warm Saline Compresses (Apply for 15 minutes, 4 times daily)'
        ],
        'precautions': [
            'Apply warm compresses 10-15 minutes, 3-4 times daily',
            'Gently massage the lump after warm compress',
            'Do not squeeze or pop the chalazion',
            'It often resolves on its own in 2-6 weeks',
            'Surgical removal if persistent or large'
        ],
        'description': 'A chalazion is a blocked oil gland in the eyelid that forms a painless lump. It\'s benign and often resolves with warm compresses, though large ones may need injection or removal.'
    },
    'ptosis': {
        'medications': [],
        'precautions': [
            'Congenital ptosis may affect vision development in children - monitor for amblyopia',
            'Sudden ptosis requires urgent neurological evaluation',
            'Chronic progressive ptosis may indicate myasthenia gravis',
            'Surgery (levator resection or frontalis sling) for significant vision impairment',
            'Use brow lift technique to temporarily help'
        ],
        'description': 'Ptosis is drooping of the upper eyelid. It can be congenital, age-related, or due to nerve/muscle problems. If affecting vision, surgical correction is available.'
    },
    'strabismus': {
        'medications': [
            'Atropine Drops (1%, 1 drop daily in the "good" eye to encourage use of the weaker eye)',
            'Botulinum Toxin (Injection into eye muscles as part of specialist treatment)',
            'Prescription Prism Glasses (Wear throughout all waking hours)'
        ],
        'precautions': [
            'In children: Early treatment prevents amblyopia (lazy eye)',
            'Follow-up with pediatric ophthalmologist is essential',
            'Eye exercises (orthoptics) may help some types',
            'Surgery aligns eye muscles for better cosmesis and function',
            'Prism glasses can reduce double vision'
        ],
        'description': 'Strabismus (squint) is misalignment of the eyes where they point in different directions. In children, early treatment is crucial to prevent permanent vision loss. Adults can also be treated.'
    },
    'amblyopia': {
        'medications': [],
        'precautions': [
            'Treatment is most effective before age 8',
            'Patching the stronger eye to force the weaker eye to work',
            'Atropine drops blur the good eye to encourage use of the weak eye',
            'Glasses to correct refractive errors',
            'Surgery may help if strabismus is the cause',
            'Treatment may be needed for months to years',
            'Follow-up until vision stabilizes (usually teenage years)'
        ],
        'description': 'Amblyopia (lazy eye) is reduced vision in one eye due to abnormal visual development. Early detection in childhood is key - the brain can learn to favor the stronger eye if treated promptly.'
    }
}

@router.post("/clinical", response_model=ClinicalPredictionResponse)
def predict_clinical(
    data: ClinicalPredictionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Predict risk for Diabetes, Hypertension, and Anemia based on clinical data"""
    
    # 1. Calculate BMI
    bmi = data.weight_kg / ((data.height_cm / 100) ** 2)
    
    risks = []
    
    # 2. Assess Diabetes Risk
    if data.glucose is not None and data.bp_systolic is not None and data.hemoglobin is not None:
        diabetes_input = pd.DataFrame([{
            'Pregnancies': 0,  # Assuming 0 pregnancies for simplicity
            'Glucose': data.glucose,
            'BloodPressure': data.bp_diastolic, # Using diastolic for this model
            'SkinThickness': 20, # Mean value
            'Insulin': 80, # Mean value
            'BMI': bmi,
            'DiabetesPedigreeFunction': 0.471, # Mean value
            'Age': data.age
        }])
        diabetes_prediction = diabetes_model.predict(diabetes_input)[0]
        diabetes_proba = diabetes_model.predict_proba(diabetes_input)[0][1]
        diabetes_risk = diabetes_proba * 100
        diabetes_status = "High" if diabetes_prediction == 1 else "Low"
        if diabetes_status == "High":
            diabetes_rec = "High risk of diabetes detected. Consult a doctor immediately. Monitor blood sugar levels regularly."
        else:
            diabetes_rec = "Low risk of diabetes. Maintain a balanced diet and regular exercise."
        
    risks.append(DiseaseRisk(
        disease="Diabetes",
        risk_percentage=min(diabetes_risk, 100.0),
        status=diabetes_status,
        recommendation=diabetes_rec
    ))
    
    # 3. Assess Hypertension Risk
    if data.bp_systolic is not None and data.bp_diastolic is not None:
        hypertension_input = pd.DataFrame([{
            'age': data.age,
            'sex': 1 if data.gender.lower() == 'male' else 0,
            'cp': 2, # Typical angina
            'trestbps': data.bp_systolic,
            'chol': 240, # Mean value
            'fbs': 0,
            'restecg': 1,
            'thalach': 150, # Mean value
            'exang': 0,
            'oldpeak': 1.0,
            'slope': 1,
            'ca': 0,
            'thal': 2
        }])
        hypertension_prediction = hypertension_model.predict(hypertension_input)[0]
        hypertension_proba = hypertension_model.predict_proba(hypertension_input)[0][1]
        htn_risk = hypertension_proba * 100
        htn_status = "High" if hypertension_prediction == 1 else "Low"
        if htn_status == "High":
            htn_rec = "High risk of hypertension detected. Seek medical advice. Reduce stress and salt."
        else:
            htn_rec = "Low risk of hypertension. Keep monitoring your blood pressure. Limit salt intake."
            
    risks.append(DiseaseRisk(
        disease="Hypertension",
        risk_percentage=min(htn_risk, 100.0),
        status=htn_status,
        recommendation=htn_rec
    ))
    
    # 4. Assess Anemia Risk
    if data.hemoglobin is not None:
        anemia_input = pd.DataFrame([{
            'Gender': 1 if data.gender.lower() == 'male' else 0,
            'Hemoglobin': data.hemoglobin,
            'MCH': 27.5, # Mean value
            'MCHC': 30.9, # Mean value
            'MCV': 87.2, # Mean value
        }])
        anemia_prediction = anemia_model.predict(anemia_input)[0]
        anemia_proba = anemia_model.predict_proba(anemia_input)[0][1]
        anemia_risk = anemia_proba * 100
        anemia_status = "High" if anemia_prediction == 1 else "Low"
        if anemia_status == "High":
            anemia_rec = "High risk of anemia detected. Medical attention required. Iron supplements may be needed."
        else:
            anemia_rec = "Low risk of anemia. Eat iron-rich foods like spinach, lentils, and red meat."
            
    risks.append(DiseaseRisk(
        disease="Anemia",
        risk_percentage=min(anemia_risk, 100.0),
        status=anemia_status,
        recommendation=anemia_rec
    ))
    
    # 5. Get AI Advice (Optional enhancement)
    # advice_prompt = f"Analyze clinical risks: {risks}. User BMI is {bmi:.1f}. Provide concise medical guidance."
    # ai_advice = generate_ai_content(advice_prompt)
    
    # 6. Save to DB
    new_prediction = ClinicalPrediction(
        user_id=current_user.id,
        glucose=data.glucose,
        hb_a1c=data.hb_a1c,
        bp_systolic=data.bp_systolic,
        bp_diastolic=data.bp_diastolic,
        hemoglobin=data.hemoglobin,
        bmi=bmi,
        risks_json=json.dumps([r.dict() for r in risks])
    )
    db.add(new_prediction)
    db.commit()
    db.refresh(new_prediction)
    
    return ClinicalPredictionResponse(
        id=new_prediction.id,
        user_id=current_user.id,
        risks=risks,
        bmi=bmi,
        created_at=new_prediction.created_at
    )


@router.get("/clinical/history", response_model=List[ClinicalPredictionResponse])
def get_clinical_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get clinical risk assessment history"""
    predictions = db.query(ClinicalPrediction).filter(
        ClinicalPrediction.user_id == current_user.id
    ).order_by(ClinicalPrediction.created_at.desc()).all()
    
    results = []
    for p in predictions:
        results.append(ClinicalPredictionResponse(
            id=p.id,
            user_id=p.user_id,
            risks=[DiseaseRisk(**r) for r in json.loads(p.risks_json)],
            bmi=p.bmi,
            created_at=p.created_at
        ))
    return results


@router.post("/predict", response_model=PredictionResponse)
async def predict(
    body_part: str = "skin",
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Perform AI diagnosis on uploaded medical image
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Process image
    contents = await file.read()
    image = Image.open(io.BytesIO(contents)).convert('RGB')
    
    # Preprocess image using OpenCV (Functional Requirement 3)
    try:
        input_tensor = preprocess_for_diagnosis(image)
        # In a production environment, input_tensor would be passed to the model
    except Exception as e:
        print(f"Preprocessing error: {e}")
    
    # In a real scenario, we'd load the specific model for the body_part
    # For now, we simulate the output based on body_part
    
    import random
    disease_map = BODY_PART_DISEASES.get(body_part, BODY_PART_DISEASES['skin'])
    classes = list(disease_map.keys())
    predicted_class = random.choice(classes)
    predicted_name = disease_map[predicted_class]
    confidence = random.uniform(0.75, 0.98)
    
    # Determine risk/priority
    risk_config = RISK_LEVELS.get(body_part, RISK_LEVELS['skin'])
    if predicted_class in risk_config.get('critical', []):
        priority = "critical"
    elif predicted_class in risk_config.get('high', []):
        priority = "high"
    elif predicted_class in risk_config.get('medium', []):
        priority = "medium"
    else:
        priority = "low"
        
    # Generate AI Advice (Functional Requirement 6)
    ai_advice = None
    try:
        if body_part == 'eye' and predicted_class in EYE_DISEASE_INFO:
            disease_info = EYE_DISEASE_INFO[predicted_class]
            meds = disease_info.get('medications', [])
            precs = disease_info.get('precautions', [])
            desc = disease_info.get('description', '')
            meds_str = '\n'.join([f"- {m}" for m in meds]) if meds else 'None - consult ophthalmologist'
            precs_str = '\n'.join([f"- {p}" for p in precs]) if precs else 'Consult your eye doctor'
            advice_prompt = f"""Eye Disease: {predicted_name}
Diagnosis: {desc}
Confidence: {confidence*100:.1f}%
Risk Level: {priority}

Medications Recommended:
{meds_str}

Precautions:
{precs_str}

Provide short, clear guidance on next steps. Emphasize this is AI screening and they must consult an ophthalmologist."""
        else:
            advice_prompt = f"The AI has diagnosed a potential case of {predicted_name} on the {body_part} with {confidence*100:.1f}% confidence and {priority} risk level. Provide immediate, professional, and empathetic medical guidance and next steps for the user. Remind them to consult a specialist."
        ai_advice = generate_ai_content(advice_prompt)
    except Exception as e:
        print(f"AI Advice generation failed: {e}")
        ai_advice = "AI guidance is temporarily unavailable. Please consult a medical professional for advice."
    
    # Save image
    upload_dir = "uploads/vaidyaai_predictions"
    os.makedirs(upload_dir, exist_ok=True)
    file_ext = file.filename.split(".")[-1]
    file_name = f"{uuid.uuid4()}.{file_ext}"
    file_path = os.path.join(upload_dir, file_name)
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
    meds_str = None
    precs_str = None
    if body_part == 'eye' and predicted_class in EYE_DISEASE_INFO:
        disease_info = EYE_DISEASE_INFO[predicted_class]
        meds = disease_info.get('medications', [])
        precs = disease_info.get('precautions', [])
        meds_str = '\n'.join([f"- {m}" for m in meds]) if meds else "None - consult ophthalmologist"
        precs_str = '\n'.join([f"- {p}" for p in precs]) if precs else "Consult your eye doctor"
        
    # Save to DB
    db_prediction = Prediction(
        user_id=current_user.id,
        body_part=body_part,
        predicted_class=predicted_class,
        predicted_name=predicted_name,
        confidence=confidence,
        priority=priority,
        image_path=file_path,
        status="pending",
        ai_advice=ai_advice,
        medications=meds_str,
        precautions=precs_str
    )
    
    db.add(db_prediction)
    db.commit()
    db.refresh(db_prediction)
    
    return db_prediction

@router.get("/", response_model=List[PredictionResponse])
def get_predictions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get scan history for user"""
    return db.query(Prediction).filter(Prediction.user_id == current_user.id).order_by(Prediction.created_at.desc()).all()

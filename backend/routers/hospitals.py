from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/hospitals", tags=["hospitals"])

class HospitalSearchRequest(BaseModel):
    pincode: Optional[str] = None
    city: Optional[str] = None
    specialist: Optional[str] = None

class HospitalOPDResponse(BaseModel):
    name: str
    address: str
    city: str
    pincode: str
    specialist: str
    distance: str
    rating: float
    phone: str
    opd_timings: str
    lat: float
    lng: float

# Mock data for demonstration
MOCK_HOSPITALS = [
    {
        "name": "City General Hospital",
        "address": "123 Main St, Central Area",
        "city": "Mumbai",
        "pincode": "400001",
        "specialist": "Cardiology",
        "distance": "1.2 km",
        "rating": 4.8,
        "phone": "+91 98765 43210",
        "opd_timings": "9:00 AM - 5:00 PM",
        "lat": 18.9322,
        "lng": 72.8355
    },
    {
        "name": "MediCare Specialist Clinic",
        "address": "456 Park Avenue, West Side",
        "city": "Mumbai",
        "pincode": "400002",
        "specialist": "Pediatrics",
        "distance": "2.5 km",
        "rating": 4.5,
        "phone": "+91 98765 43211",
        "opd_timings": "10:00 AM - 6:00 PM",
        "lat": 18.9400,
        "lng": 72.8200
    },
    {
        "name": "St. Jude Children's Hospital",
        "address": "789 Hill Road, North Mumbai",
        "city": "Mumbai",
        "pincode": "400050",
        "specialist": "Pediatrics",
        "distance": "3.8 km",
        "rating": 4.9,
        "phone": "+91 98765 43212",
        "opd_timings": "8:00 AM - 4:00 PM",
        "lat": 19.0544,
        "lng": 72.8402
    },
    {
        "name": "Apollo Health City",
        "address": "Jubilee Hills",
        "city": "Hyderabad",
        "pincode": "500033",
        "specialist": "Neurology",
        "distance": "5.0 km",
        "rating": 4.7,
        "phone": "+91 40 2360 7777",
        "opd_timings": "9:00 AM - 8:00 PM",
        "lat": 17.4265,
        "lng": 78.4123
    },
    {
        "name": "Fortis Hospital",
        "address": "Bannerghatta Road",
        "city": "Bangalore",
        "pincode": "560076",
        "specialist": "Orthopedics",
        "distance": "4.2 km",
        "rating": 4.6,
        "phone": "+91 80 6621 4444",
        "opd_timings": "10:00 AM - 7:00 PM",
        "lat": 12.8945,
        "lng": 77.5989
    },
    {
        "name": "Skin Care Center",
        "address": "MG Road, Pune",
        "city": "Pune",
        "pincode": "411001",
        "specialist": "Dermatology",
        "distance": "2.0 km",
        "rating": 4.4,
        "phone": "+91 20 2612 3456",
        "opd_timings": "11:00 AM - 6:00 PM",
        "lat": 18.5204,
        "lng": 73.8567
    },
    {
        "name": "Apple Hospital",
        "address": "Tarabai Park",
        "city": "Kolhapur",
        "pincode": "416003",
        "specialist": "General Physician",
        "distance": "1.5 km",
        "rating": 4.6,
        "phone": "+91 231 265 1234",
        "opd_timings": "9:00 AM - 9:00 PM",
        "lat": 16.7088,
        "lng": 74.2433
    },
    {
        "name": "Aster Aadhar Hospital",
        "address": "Shastri Nagar",
        "city": "Kolhapur",
        "pincode": "416010",
        "specialist": "Cardiology",
        "distance": "3.2 km",
        "rating": 4.8,
        "phone": "+91 231 266 1234",
        "opd_timings": "24 Hours",
        "lat": 16.6917,
        "lng": 74.2333
    },
    {
        "name": "Diamond Hospital",
        "address": "Shahupuri",
        "city": "Kolhapur",
        "pincode": "416001",
        "specialist": "Pediatrics",
        "distance": "0.8 km",
        "rating": 4.4,
        "phone": "+91 231 267 1234",
        "opd_timings": "10:00 AM - 7:00 PM",
        "lat": 16.7050,
        "lng": 74.2420
    }
]

@router.post("/search", response_model=List[HospitalOPDResponse])
def search_hospitals(request: HospitalSearchRequest):
    """Search for hospitals based on pincode, city, and specialist"""
    print(f"Hospital Search Request: {request}")
    results = MOCK_HOSPITALS
    
    # Strip whitespace and check if empty
    city_query = request.city.strip().lower() if request.city else ""
    pincode_query = request.pincode.strip() if request.pincode else ""
    specialist_query = request.specialist.strip().lower() if request.specialist else ""

    # If everything is empty, return all mock hospitals for demo purposes
    if not city_query and not pincode_query and not specialist_query:
        print("Empty search, returning all mock hospitals")
        return results

    if city_query:
        results = [h for h in results if city_query in h["city"].lower()]
    
    if pincode_query:
        results = [h for h in results if pincode_query in h["pincode"]]
        
    if specialist_query:
        results = [h for h in results if specialist_query in h["specialist"].lower()]
        
    print(f"Search Results Count: {len(results)}")
    return results

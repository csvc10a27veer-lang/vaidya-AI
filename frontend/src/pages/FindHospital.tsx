import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Search, Phone, Navigation, Star, Mic, Paperclip, Clock, Building, ChevronDown, Calendar, User, Activity, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useRef, useState, useEffect } from "react";
import api from "@/services/api";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in React-Leaflet
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIconRetina from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIconRetina,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const UserIcon = L.icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const HospitalIcon = L.icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

const SPECIALISTS = [
  "All Specialists",
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "Gastroenterology",
  "General Physician",
  "Gynecology",
  "Nephrology",
  "Neurology",
  "Oncology",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Pulmonology",
  "Radiology",
  "Urology"
];

interface Hospital {
  name: string;
  address: string;
  city: string;
  pincode: string;
  specialist: string;
  distance: string;
  rating: number;
  phone: string;
  opd_timings: string;
  lat: number;
  lng: number;
}

// Helper to update map view
function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

export default function FindHospital() {
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [specialist, setSpecialist] = useState("All Specialists");
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [nearbyHospitals, setNearbyHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]); // India center
  const [mapZoom, setMapZoom] = useState(5);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingStep, setBookingOpen] = useState(1);
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const { toast } = useToast();

  // Mock user profile for pre-filling
  const userProfile = {
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+91 98765 43210",
    age: 28,
    bloodGroup: "O+"
  };

  const [availableSlots] = useState([
    { time: "09:30 AM", status: "Available", aiFastest: false },
    { time: "10:15 AM", status: "Available", aiFastest: true },
    { time: "11:00 AM", status: "Booked", aiFastest: false },
    { time: "02:30 PM", status: "Available", aiFastest: false },
    { time: "04:00 PM", status: "Available", aiFastest: false },
  ]);

  // Haversine formula to calculate distance in km
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post("/hospitals/search", {
        pincode,
        city,
        specialist: specialist === "All Specialists" ? "" : specialist
      });
      
      const allHospitals = response.data;
      setHospitals(allHospitals);
      console.log("Hospital search results:", allHospitals);

      // If user location is available, filter nearby hospitals (10km)
      if (userLocation) {
        const nearby = allHospitals.filter((h: Hospital) => {
          const dist = calculateDistance(userLocation[0], userLocation[1], h.lat, h.lng);
          return dist <= 10;
        });
        setNearbyHospitals(nearby);
      } else {
        setNearbyHospitals(allHospitals);
      }

      if (allHospitals.length === 0) {
        toast({
          title: "No Hospitals Found",
          description: "Try searching for a different city or specialist.",
        });
      } else {
        // Center map on the first result if available
        setMapCenter([allHospitals[0].lat, allHospitals[0].lng]);
        setMapZoom(13);
      }
    } catch (error: any) {
      console.error("Search error:", error);
      toast({
        variant: "destructive",
        title: "Search Failed",
        description: error.response?.data?.detail || "Could not connect to the server.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = (hospital: Hospital) => {
    setSelectedHospital(hospital);
    setIsBookingOpen(true);
    setBookingOpen(1);
  };

  const confirmNavigation = () => {
    if (!selectedHospital) return;
    const query = encodeURIComponent(`${selectedHospital.name}, ${selectedHospital.address}, ${selectedHospital.city} ${selectedHospital.pincode}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    setIsBookingOpen(false);
  };

  const handleBookSlot = async () => {
    setIsBookingLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsBookingLoading(false);
    setIsBookingOpen(false);
    toast({
      title: "Slot Booked Successfully!",
      description: `Your appointment at ${selectedHospital?.name} is confirmed. AI has pre-filled your registration form.`,
    });
    // Still open navigation after booking
    confirmNavigation();
  };

  const handleCall = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  useEffect(() => {
    // Get user's current location
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          setMapCenter([latitude, longitude]);
          setMapZoom(12);
          toast({
            title: "Location Detected",
            description: "Showing hospitals within 10km of your location.",
          });
        },
        (error) => {
          console.error("Geolocation error:", error);
          // Fallback to a default location (e.g., Kolhapur for demo) if location access denied
          setUserLocation([16.7050, 74.2433]); 
          setMapCenter([16.7050, 74.2433]);
          setMapZoom(12);
        }
      );
    }

    const initSearch = async () => {
      console.log("Initial search starting...");
      await handleSearch();
    };
    initSearch();
  }, []);

  return (
    <div className="flex-1 p-4 md:p-6 space-y-6 overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Find Nearby Hospitals & OPD</h1>
        <p className="text-sm text-muted-foreground">Search by city, pincode, and specialist to find the right care</p>
      </div>

      <Card className="border-border/40 shadow-sm bg-card/50 backdrop-blur-sm p-6 mb-6">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="City (e.g. Mumbai)" 
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="pl-10 rounded-xl bg-background border-border/40 focus:ring-primary/20 h-12" 
            />
          </div>
          <div className="relative">
            <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Pincode (e.g. 400001)" 
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="pl-10 rounded-xl bg-background border-border/40 focus:ring-primary/20 h-12" 
            />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
            <Select 
              value={specialist} 
              onValueChange={setSpecialist}
            >
              <SelectTrigger className="pl-10 rounded-xl bg-background border-border/40 focus:ring-primary/20 h-12">
                <SelectValue placeholder="Select Specialist" />
              </SelectTrigger>
              <SelectContent>
                {SPECIALISTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button 
              type="submit" 
              className="flex-1 rounded-xl gradient-primary shadow-lg shadow-primary/20 h-12"
              disabled={loading}
            >
              {loading ? "Searching..." : "Find Hospital"}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-350px)]">
        <div className="space-y-4 overflow-y-auto pr-2">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
              {userLocation ? "Hospitals within 10km" : "Available Hospitals"}
            </h2>
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-bold">
              {nearbyHospitals.length} Found
            </span>
          </div>

          {nearbyHospitals.map((h, i) => (
            <Card key={i} className="border-border/40 shadow-sm hover:shadow-md transition-all group overflow-hidden cursor-pointer" onClick={() => {
              setMapCenter([h.lat, h.lng]);
              setMapZoom(15);
            }}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle className="text-lg group-hover:text-primary transition-colors">{h.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-primary uppercase tracking-wider">{h.specialist}</p>
                      <span className="w-1 h-1 rounded-full bg-border" />
                      <p className="text-xs text-muted-foreground">{h.city}, {h.pincode}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold bg-amber-500/10 text-amber-600 px-2 py-1 rounded-full">
                    <Star size={12} fill="currentColor" />
                    {h.rating}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin size={14} className="text-primary/60" />
                    {h.address} ({h.distance})
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock size={14} className="text-primary/60" />
                    <span className="font-medium text-foreground/80">OPD Timings:</span> {h.opd_timings}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone size={14} className="text-primary/60" />
                    {h.phone}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCall(h.phone);
                    }}
                  >
                    Call Clinic
                  </Button>
                  <Button 
                    className="flex-1 rounded-xl gradient-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNavigate(h);
                    }}
                  >
                    <Navigation size={14} className="mr-2" />
                    Navigate
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {nearbyHospitals.length === 0 && !loading && (
            <div className="text-center py-12 bg-muted/10 rounded-2xl border border-dashed border-border/40">
              <Search size={48} className="text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground font-medium">No hospitals found within 10km.</p>
              <Button 
                variant="link" 
                onClick={() => setNearbyHospitals(hospitals)}
                className="text-primary mt-2"
              >
                Show all available hospitals
              </Button>
            </div>
          )}
        </div>

        <Card className="border-border/40 shadow-xl overflow-hidden min-h-[500px] bg-muted/20 relative z-0">
          <MapContainer 
            center={mapCenter} 
            zoom={mapZoom} 
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <ChangeView center={mapCenter} zoom={mapZoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {userLocation && (
              <Marker position={userLocation} icon={UserIcon}>
                <Popup className="font-bold">You are here</Popup>
              </Marker>
            )}

            {nearbyHospitals.map((h, i) => (
              <Marker key={i} position={[h.lat, h.lng]} icon={HospitalIcon}>
                <Popup>
                  <div className="p-1">
                    <h3 className="font-bold text-sm mb-1">{h.name}</h3>
                    <p className="text-xs text-muted-foreground mb-2">{h.specialist}</p>
                    <Button 
                      size="sm" 
                      className="w-full h-7 text-[10px] gradient-primary"
                      onClick={() => handleNavigate(h)}
                    >
                      Get Directions
                    </Button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </Card>
      </div>

      <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
          <div className="gradient-primary p-6 text-white relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Calendar size={120} />
            </div>
            <DialogHeader className="relative z-10">
              <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                <Zap className="fill-white text-white" size={24} />
                Smart Booking
              </DialogTitle>
              <DialogDescription className="text-white/80 font-medium">
                Book a slot at {selectedHospital?.name}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-6">
            {bookingStep === 1 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Select a Time Slot</Label>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE AVAILABILITY
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {availableSlots.map((slot, i) => (
                    <button
                      key={i}
                      disabled={slot.status === "Booked"}
                      className={`p-3 rounded-2xl text-sm font-bold border-2 transition-all flex flex-col items-center gap-1 relative overflow-hidden ${
                        slot.status === "Booked" 
                          ? "bg-muted/50 border-transparent text-muted-foreground cursor-not-allowed" 
                          : slot.aiFastest 
                            ? "border-primary bg-primary/5 text-primary shadow-sm" 
                            : "border-border/40 hover:border-primary/50"
                      }`}
                      onClick={() => setBookingOpen(2)}
                    >
                      {slot.time}
                      <span className="text-[10px] opacity-60 font-medium">{slot.status}</span>
                      {slot.aiFastest && (
                        <div className="absolute top-0 right-0 bg-primary text-[8px] text-white px-1.5 py-0.5 rounded-bl-lg font-black uppercase tracking-tighter">
                          AI FASTEST
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 space-y-3">
                  <div className="flex items-center gap-2 text-primary font-bold text-sm mb-1">
                    <User size={16} />
                    AI Pre-filled Registration
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="text-muted-foreground font-medium uppercase tracking-tighter">Patient Name</p>
                      <p className="font-bold text-foreground">{userProfile.name}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground font-medium uppercase tracking-tighter">Contact</p>
                      <p className="font-bold text-foreground">{userProfile.phone}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground font-medium uppercase tracking-tighter">Age / Gender</p>
                      <p className="font-bold text-foreground">{userProfile.age} Yrs / Male</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground font-medium uppercase tracking-tighter">Blood Group</p>
                      <p className="font-bold text-foreground">{userProfile.bloodGroup}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-primary/60 italic border-t border-primary/10 pt-2 mt-2">
                    ✨ AI has pre-filled this form using your health profile.
                  </p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-6 pt-0 flex gap-2">
            <Button 
              variant="outline" 
              className="flex-1 rounded-xl h-12 font-bold"
              onClick={confirmNavigation}
            >
              Skip & Navigate
            </Button>
            {bookingStep === 2 && (
              <Button 
                className="flex-1 rounded-xl h-12 font-bold gradient-primary shadow-lg shadow-primary/20"
                onClick={handleBookSlot}
                disabled={isBookingLoading}
              >
                {isBookingLoading ? "Processing..." : "Confirm & Book"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapContainer, TileLayer, Circle, Popup } from "react-leaflet";
import { AlertTriangle, Info } from "lucide-react";
import "leaflet/dist/leaflet.css";

const HOTSPOTS = [
  { id: 1, disease: "Flu", intensity: "High", radius: 5000, position: [18.9322, 72.8355], city: "Mumbai", cases: 150 },
  { id: 2, disease: "Dengue", intensity: "Medium", radius: 3000, position: [18.5204, 73.8567], city: "Pune", cases: 45 },
  { id: 3, disease: "Flu", intensity: "Low", radius: 2000, position: [16.7050, 74.2433], city: "Kolhapur", cases: 12 },
  { id: 4, disease: "Malaria", intensity: "Medium", radius: 4000, position: [17.4265, 78.4123], city: "Hyderabad", cases: 30 },
];

export function DiseaseOutbreakMap() {
  return (
    <Card className="border-border/40 shadow-xl overflow-hidden bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2 text-foreground">
            <AlertTriangle className="text-amber-500" size={20} />
            Disease Outbreak Early Warning
          </CardTitle>
          <div className="flex gap-2">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase">High Risk</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Medium Risk</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-[400px] relative z-0">
          <MapContainer 
            center={[18.9322, 72.8355]} 
            zoom={6} 
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {HOTSPOTS.map((h) => (
              <Circle
                key={h.id}
                center={h.position as [number, number]}
                radius={h.radius}
                pathOptions={{
                  fillColor: h.intensity === "High" ? "#ef4444" : h.intensity === "Medium" ? "#f59e0b" : "#3b82f6",
                  color: h.intensity === "High" ? "#ef4444" : h.intensity === "Medium" ? "#f59e0b" : "#3b82f6",
                  fillOpacity: 0.4
                }}
              >
                <Popup>
                  <div className="p-1">
                    <h3 className="font-bold text-sm text-foreground">{h.disease} Outbreak</h3>
                    <p className="text-xs text-muted-foreground">{h.city} - {h.intensity} Intensity</p>
                    <div className="mt-2 flex items-center gap-2 bg-muted/50 p-2 rounded-lg">
                      <div className="text-lg font-black text-primary">{h.cases}</div>
                      <div className="text-[10px] leading-tight text-muted-foreground font-bold uppercase">Reported<br/>Cases</div>
                    </div>
                  </div>
                </Popup>
              </Circle>
            ))}
          </MapContainer>
          <div className="absolute bottom-4 left-4 z-[1000] bg-background/90 backdrop-blur-md p-3 rounded-xl border border-border/40 shadow-lg max-w-[200px]">
            <div className="flex items-start gap-2">
              <Info size={14} className="text-primary mt-0.5" />
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Based on community reports and regional data. <strong>Stay safe!</strong>
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

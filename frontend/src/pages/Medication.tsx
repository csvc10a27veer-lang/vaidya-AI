import React, { useState } from "react";
import { toast } from "sonner";
import { Pill, AlertTriangle, ShieldCheck, Activity, Clock, Calendar, Dose } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import api from "../services/api";

type MedicationRecommended = {
  name: string;
  price: string;
  purpose: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
};

type MedicationResponse = {
  warning: string | null;
  recommendations: MedicationRecommended[] | null;
};

const commonSymptoms = [
  "Mild fever",
  "Flu",
  "Cold",
  "Cough",
  "Diarrhea",
  "Food poisoning",
  "Vomiting"
];

export default function Medication() {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [temperature, setTemperature] = useState<string>("98.6");
  const [duration, setDuration] = useState<string>("1");
  const [age, setAge] = useState<string>("25");
  const [response, setResponse] = useState<MedicationResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) => 
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSymptoms.length === 0) {
      toast.error("Please select at least one symptom");
      return;
    }
    
    // Basic validation
    if (!temperature || isNaN(parseFloat(temperature))) {
      toast.error("Please enter a valid temperature");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/medication/recommend", {
        symptoms: selectedSymptoms,
        temperature: parseFloat(temperature),
        duration_days: parseInt(duration) || 1,
        age: parseInt(age) || 25
      });
      
      setResponse(data);
    } catch (err) {
      console.error("Medication fetch error:", err);
      toast.error("Failed to fetch recommendations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-5xl mx-auto w-full animate-fade-in">
      <div className="flex items-center gap-4 mb-8">
        <div className="h-12 w-12 rounded-2xl bg-teal-500/20 flex items-center justify-center text-teal-600">
          <Pill className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Medication Guide</h1>
          <p className="text-muted-foreground mt-1">Get initial OTC medicine recommendations based on your symptoms.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="glass-card border-none shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Symptom Details
            </CardTitle>
            <CardDescription>Enter details to get safe medication recommendations</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Select Symptoms</Label>
                <div className="flex flex-wrap gap-2">
                  {commonSymptoms.map((symptom) => (
                    <button
                      key={symptom}
                      type="button"
                      onClick={() => toggleSymptom(symptom)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        selectedSymptoms.includes(symptom)
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border"
                      }`}
                    >
                      {symptom}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="temp">Body Temperature (°F)</Label>
                  <Input 
                    id="temp" 
                    type="number" 
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value)}
                    className="bg-background/50 border-input font-medium"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="days">Duration (Days)</Label>
                  <Input 
                    id="days" 
                    type="number" 
                    min="1"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="bg-background/50 border-input font-medium"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="age">Patient Age</Label>
                <Input 
                  id="age" 
                  type="number" 
                  min="0"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="bg-background/50 border-input font-medium w-full"
                  required
                />
              </div>

              <Button type="submit" disabled={loading} className="w-full shadow-lg hover:shadow-xl transition-all">
                {loading ? "Analyzing..." : "Get Recommendations"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {response ? (
            <div className="animate-fade-in-up">
              {response.warning ? (
                <Card className="bg-destructive/10 border-destructive/20 shadow-md">
                  <CardHeader>
                    <CardTitle className="text-destructive flex items-center gap-2">
                      <AlertTriangle className="h-6 w-6" />
                      Critical Warning
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-destructive font-semibold text-lg">{response.warning}</p>
                    <p className="text-sm mt-3 opacity-80">Do not rely on OTC medications for this condition.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <Card className="bg-emerald-500/10 border-emerald-500/20">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-emerald-700 dark:text-emerald-400 flex items-center gap-2 text-lg">
                        <ShieldCheck className="h-5 w-5" />
                        Safe for OTC Medication
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-emerald-800 dark:text-emerald-300">
                      Based on the provided details, your condition appears safe for over-the-counter administration.
                    </CardContent>
                  </Card>
                  
                  <div className="grid gap-3">
                    <h3 className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mt-4">Recommended Medicines</h3>
                    {response.recommendations?.map((med, idx) => (
                      <Card key={idx} className="border border-border/50 shadow-sm hover:shadow-md transition-all overflow-hidden group">
                        <CardContent className="p-0">
                          <div className="p-4 flex justify-between items-start bg-card group-hover:bg-accent/5 transition-colors">
                            <div>
                              <h4 className="font-bold text-foreground text-lg flex items-center gap-2">
                                <Pill className="h-5 w-5 text-primary" />
                                {med.name}
                              </h4>
                              <p className="text-sm text-muted-foreground font-medium mt-0.5">{med.purpose}</p>
                            </div>
                            <span className="inline-block bg-primary/10 text-primary px-3 py-1 rounded-full font-bold text-sm whitespace-nowrap">
                              {med.price}
                            </span>
                          </div>
                          
                          {(med.dosage || med.frequency || med.duration) && (
                            <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-border/40 pt-3 bg-muted/20">
                              {med.dosage && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Activity className="h-3.5 w-3.5 text-primary/70" />
                                  <span className="font-semibold text-foreground/70">Dosage:</span> {med.dosage}
                                </div>
                              )}
                              {med.frequency && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Clock className="h-3.5 w-3.5 text-primary/70" />
                                  <span className="font-semibold text-foreground/70">When:</span> {med.frequency}
                                </div>
                              )}
                              {med.duration && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Calendar className="h-3.5 w-3.5 text-primary/70" />
                                  <span className="font-semibold text-foreground/70">Days:</span> {med.duration}
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
             <div className="h-full min-h-[300px] rounded-2xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center text-muted-foreground p-8 text-center bg-muted/5">
                <Pill className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="font-medium text-foreground/80">Awaiting Information</p>
                <p className="text-sm mt-2 max-w-[250px]">Fill out the details on the left to receive safe over-the-counter medication recommendations.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}

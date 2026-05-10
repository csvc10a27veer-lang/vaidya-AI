import { DiseaseOutbreakMap } from "@/components/dashboard/DiseaseOutbreakMap";

export default function OutbreakPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-heading font-extrabold tracking-tight text-foreground">Outbreak Early Warning</h1>
        <p className="text-muted-foreground font-medium">Real-time monitoring of regional disease hotspots and spreading trends.</p>
      </div>
      <DiseaseOutbreakMap />
    </div>
  );
}

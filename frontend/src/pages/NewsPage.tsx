import { HealthNews } from "@/components/dashboard/HealthNews";

export default function NewsPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-heading font-extrabold tracking-tight text-foreground">Health News</h1>
        <p className="text-muted-foreground font-medium">Stay updated with the latest health trends and medical breakthroughs.</p>
      </div>
      <HealthNews />
    </div>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Newspaper, ArrowUpRight, Clock, Tag } from "lucide-react";

const HEALTH_NEWS = [
  {
    id: 1,
    title: "Rising Flu Cases in Maharashtra: Preventive Measures to Take",
    source: "Health Desk",
    time: "2 hours ago",
    category: "Outbreak",
    trend: "Trending"
  },
  {
    id: 2,
    title: "New AI Study Shows Improved Early Detection of Diabetic Retinopathy",
    source: "MedDaily",
    time: "5 hours ago",
    category: "Innovation",
    trend: "Hot"
  },
  {
    id: 3,
    title: "Community Guidelines Updated for Dengue Prevention this Monsoon",
    source: "Public Health",
    time: "1 day ago",
    category: "Public Health",
    trend: "Official"
  }
];

export function HealthNews() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
          <Newspaper className="text-primary" size={20} />
          Regional Health News
        </h2>
        <button className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
          View All <ArrowUpRight size={14} />
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {HEALTH_NEWS.map((news) => (
          <Card key={news.id} className="border-border/40 bg-card/50 backdrop-blur-sm hover:shadow-md transition-all cursor-pointer group">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  {news.category}
                </span>
                <span className="text-[10px] text-emerald-600 font-black italic">
                  {news.trend}
                </span>
              </div>
              <h3 className="font-bold text-sm leading-tight group-hover:text-primary transition-colors">
                {news.title}
              </h3>
              <div className="flex items-center justify-between pt-2 border-t border-border/40">
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium">
                  <Tag size={10} />
                  {news.source}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium">
                  <Clock size={10} />
                  {news.time}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

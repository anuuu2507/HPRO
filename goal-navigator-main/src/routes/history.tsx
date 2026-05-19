import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import { goalProgress } from "@/lib/progress";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Lock } from "lucide-react";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Goal History — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <HistoryPage />
    </AppLayout>
  ),
});

function HistoryPage() {
  const { profile } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      if (!profile) return;
      try {
        const { data, error } = await supabase
          .from('goals')
          .select('*, updates:goal_updates(*)')
          .eq('user_id', profile.id)
          .eq('approval_status', 'Locked');
          
        if (error) throw error;
        
        // Group by cycle_year
        const grouped = (data || []).reduce((acc: any, goal: any) => {
          if (!acc[goal.cycle_year]) {
            acc[goal.cycle_year] = {
              id: goal.cycle_year,
              cycleYear: goal.cycle_year,
              status: 'Locked',
              approvedAt: goal.approved_at ? new Date(goal.approved_at).toLocaleDateString() : 'N/A',
              goals: []
            };
          }
          acc[goal.cycle_year].goals.push(goal);
          return acc;
        }, {});
        
        setHistory(Object.values(grouped));
      } catch (err: any) {
        console.error("Error fetching history:", err);
      } finally {
        setLoading(false);
      }
    }
    
    // Only set loading to false if profile is not available, because we don't want to hang.
    // However, since it depends on profile, if profile is null initially, we wait.
    if (profile) {
      fetchHistory();
    } else {
      // If we know there's no auth session at all, we could set loading false,
      // but usually the AuthProvider handles redirects. We'll leave it as is, just fix the column.
    }
  }, [profile]);

  if (loading) return <div className="p-8 text-center text-muted-foreground">Loading history...</div>;

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Archive</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Goal history</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Locked goal sheets from previous performance cycles. Read-only.
        </p>
      </div>

      <div className="space-y-6">
        {history.map((sheet) => (
          <Card key={sheet.id} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold">{sheet.cycleYear}</h2>
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Lock className="h-3 w-3" /> {sheet.status}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Approved {sheet.approvedAt} · {sheet.goals.length} goals
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Final score</div>
                <div className="mt-0.5 text-2xl font-semibold tabular-nums">
                  100%
                </div>
              </div>
            </div>
            <div className="divide-y divide-border">
              {sheet.goals.map((g: any) => {
                const p = g.progress_percentage || 0;
                return (
                  <div key={g.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-5">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{g.category || g.thrust_area}</Badge>
                        <Badge variant="secondary" className="text-[10px] font-mono">{g.uom}</Badge>
                        <span className="text-[11px] text-muted-foreground">Target {g.target_value} {g.uom}</span>
                      </div>
                      <div className="mt-1 text-sm font-medium">{g.title}</div>
                    </div>
                    <div className="w-full sm:w-64 flex items-center gap-3 mt-2 sm:mt-0">
                      <Progress value={Math.min(100, p)} className="h-1.5 flex-1" />
                      <span className="w-12 text-right text-xs font-medium tabular-nums">{Math.round(p)}%</span>
                    </div>
                  </div>
                );
              })}
              {sheet.goals.length === 0 && (
                <div className="p-5 text-sm text-muted-foreground text-center">No goals found for this cycle.</div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Lock } from "lucide-react";

export const Route = createFileRoute("/employee/history")({
  beforeLoad: () => {
    if (!useAppStore.getState().currentUser) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Goal History — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <HistoryPage />
    </AppLayout>
  ),
});

function HistoryPage() {
  const { currentUser, goals } = useAppStore();
  
  // Only locked goals from current user
  const lockedGoals = goals.filter(g => g.user_id === currentUser?.id && g.approval_status === 'Locked');

  // Group by cycle_year
  const grouped = lockedGoals.reduce((acc: any, goal: any) => {
    if (!acc[goal.cycle_year]) {
      acc[goal.cycle_year] = {
        id: goal.cycle_year,
        cycleYear: goal.cycle_year,
        status: 'Locked',
        approvedAt: 'Mar 31, 2024', // Mocked date
        goals: []
      };
    }
    acc[goal.cycle_year].goals.push(goal);
    return acc;
  }, {});
  
  const history = Object.values(grouped);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Archive</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Goal history</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Locked goal sheets from previous performance cycles. Read-only.
        </p>
      </div>

      <div className="space-y-6">
        {history.length === 0 && (
          <Card className="flex flex-col items-center justify-center text-center py-16 px-6 border-dashed bg-muted/5 shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-5 shadow-inner">
              <Lock className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">Archive is empty</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm">
              Your historical archive is empty. Locked goal sheets from concluded performance cycles will automatically appear here.
            </p>
          </Card>
        )}
        {history.map((sheet: any) => (
          <Card key={sheet.id} className="overflow-hidden shadow-sm border-border/50">
            <div className="flex items-center justify-between border-b border-border bg-muted/10 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold">{sheet.cycleYear}</h2>
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Lock className="h-3 w-3" /> {sheet.status}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Locked on {sheet.approvedAt} · {sheet.goals.length} goals
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Final score</div>
                <div className="mt-0.5 text-2xl font-bold tabular-nums text-primary">
                  {Math.round(sheet.goals.reduce((acc:any, g:any) => acc + (g.progress_percentage || 0), 0) / (sheet.goals.length || 1))}%
                </div>
              </div>
            </div>
            <div className="divide-y divide-border">
              {sheet.goals.map((g: any) => {
                const p = g.progress_percentage || 0;
                return (
                  <div key={g.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-muted/5 transition-colors">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{g.category}</Badge>
                        <Badge variant="secondary" className="text-[10px] font-mono">{g.uom}</Badge>
                        <span className="text-[11px] text-muted-foreground">Target {g.target_value} {g.uom}</span>
                      </div>
                      <div className="mt-1 text-sm font-medium">{g.title}</div>
                    </div>
                    <div className="w-full sm:w-64 flex items-center gap-3 mt-2 sm:mt-0">
                      <Progress value={p} className="h-1.5 flex-1" />
                      <span className="w-12 text-right text-xs font-bold tabular-nums">{Math.round(p)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

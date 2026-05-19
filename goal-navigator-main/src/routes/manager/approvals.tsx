import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, X } from "lucide-react";

export const Route = createFileRoute("/manager/approvals")({
  beforeLoad: () => {
    const user = useAppStore.getState().currentUser;
    if (!user) throw redirect({ to: "/login" });
    if (user.role === "Employee") throw redirect({ to: "/employee/dashboard" });
  },
  head: () => ({ meta: [{ title: "Pending Approvals — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <ManagerApprovals />
    </AppLayout>
  ),
});

function ManagerApprovals() {
  const { currentUser, goals, users, updateGoal } = useAppStore();

  const directReports = users.filter(u => u.manager_id === currentUser?.id);
  const reportIds = directReports.map(u => u.id);

  const pendingGoals = goals.filter(g => reportIds.includes(g.user_id) && g.approval_status === 'Submitted');

  const handleAction = (id: string, action: 'Approved' | 'Rework') => {
    updateGoal(id, { 
      approval_status: action,
      approved_at: action === 'Approved' ? new Date().toISOString() : undefined
    });
    toast.success(`Goal ${action.toLowerCase()} successfully`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pending Approvals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review and approve goals submitted by your team members.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-sm font-semibold mb-4">Awaiting Review ({pendingGoals.length})</h2>
        <div className="space-y-4">
          {pendingGoals.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-12 border-dashed border rounded-lg">
              No goals pending approval right now.
            </div>
          )}
          {pendingGoals.map((g) => {
            const employee = users.find(u => u.id === g.user_id);
            return (
              <div key={g.id} className="flex flex-col gap-3 rounded-lg border border-border p-5 bg-card hover:border-primary/30 transition-colors shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-sm text-primary">{employee?.full_name || 'Unknown User'}</div>
                    <div className="mt-1 text-base font-semibold">{g.title}</div>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-[10px]">{g.category}</Badge>
                      <Badge variant={g.priority === 'High' || g.priority === 'Critical' ? 'destructive' : 'secondary'} className="text-[10px]">
                        {g.priority}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground ml-2">Weight: {g.weightage}%</span>
                      <span className="text-[11px] text-muted-foreground">Target: {g.target_value} {g.uom}</span>
                    </div>
                    {g.description && (
                      <p className="text-xs text-muted-foreground mt-2 mt-2 border-l-2 border-primary/20 pl-2">
                        {g.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-4 mt-2 border-t border-border">
                  <Button size="sm" variant="outline" onClick={() => handleAction(g.id, 'Rework')} className="text-destructive hover:bg-destructive/10 hover:text-destructive flex-1">
                    <X className="h-4 w-4 mr-2" /> Request Rework
                  </Button>
                  <Button size="sm" onClick={() => handleAction(g.id, 'Approved')} className="flex-1">
                    <Check className="h-4 w-4 mr-2" /> Approve Goal
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

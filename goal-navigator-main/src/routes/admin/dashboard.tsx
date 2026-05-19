import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Users, Target, Activity } from "lucide-react";

export const Route = createFileRoute("/admin/dashboard")({
  beforeLoad: () => {
    const user = useAppStore.getState().currentUser;
    if (!user) throw redirect({ to: "/login" });
    if (user.role !== "HR/Admin") throw redirect({ to: "/employee/dashboard" });
  },
  head: () => ({ meta: [{ title: "Admin Dashboard — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <AdminDashboard />
    </AppLayout>
  ),
});

function AdminDashboard() {
  const { users, goals } = useAppStore();

  const lockedGoals = goals.filter(g => g.approval_status === 'Locked');

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Organization Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          High-level statistics for HR and Administrators.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-6 flex items-center justify-between border-l-4 border-l-primary shadow-sm bg-gradient-to-br from-card to-primary/5 hover:shadow-md transition-shadow">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Users</div>
            <div className="mt-2 text-3xl font-bold">{users.length}</div>
          </div>
          <div className="rounded-full bg-primary/10 p-3">
            <Users className="h-6 w-6 text-primary" />
          </div>
        </Card>
        <Card className="p-6 flex items-center justify-between border-l-4 border-l-warning shadow-sm bg-gradient-to-br from-card to-warning/5 hover:shadow-md transition-shadow">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Goals Tracked</div>
            <div className="mt-2 text-3xl font-bold">{goals.length}</div>
          </div>
          <div className="rounded-full bg-warning/10 p-3">
            <Target className="h-6 w-6 text-warning" />
          </div>
        </Card>
        <Card className="p-6 flex items-center justify-between border-l-4 border-l-success shadow-sm bg-gradient-to-br from-card to-success/5 hover:shadow-md transition-shadow">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Completed / Locked</div>
            <div className="mt-2 text-3xl font-bold">{lockedGoals.length}</div>
          </div>
          <div className="rounded-full bg-success/10 p-3">
            <Activity className="h-6 w-6 text-success" />
          </div>
        </Card>
      </div>
    </div>
  );
}

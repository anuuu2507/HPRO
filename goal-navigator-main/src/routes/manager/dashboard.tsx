import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Users, Activity, Target, Download, Plus, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/manager/dashboard")({
  beforeLoad: () => {
    const user = useAppStore.getState().currentUser;
    if (!user) throw redirect({ to: "/login" });
    if (user.role === "Employee") throw redirect({ to: "/employee/dashboard" });
  },
  head: () => ({ meta: [{ title: "Manager Dashboard — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <ManagerDashboard />
    </AppLayout>
  ),
});

function ManagerDashboard() {
  const { currentUser, goals, users } = useAppStore();

  // Get direct reports
  const directReports = users.filter(u => u.manager_id === currentUser?.id);
  const reportIds = directReports.map(u => u.id);

  // Get team goals
  const teamGoals = goals.filter(g => reportIds.includes(g.user_id));
  
  const pendingCount = teamGoals.filter(g => g.approval_status === 'Submitted').length;
  const completedCount = teamGoals.filter(g => g.approval_status === 'Locked').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manager Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor your team's overall progress and performance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.success("Exporting team report as PDF...")}>
            <Download className="h-4 w-4 mr-2" /> Export Report
          </Button>
          <AssignGoalDialog teamMembers={directReports} />
          <Button asChild size="sm">
            <Link to="/manager/approvals">
              Review Approvals <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5 flex items-center justify-between border-l-4 border-l-primary/50">
          <div>
            <div className="text-xs text-muted-foreground">Total Team Goals</div>
            <div className="mt-1 text-2xl font-semibold">{teamGoals.length}</div>
          </div>
          <Target className="h-8 w-8 text-primary/30" />
        </Card>
        <Card className="p-5 flex items-center justify-between border-l-4 border-l-warning/50">
          <div>
            <div className="text-xs text-muted-foreground">Pending Approvals</div>
            <div className="mt-1 text-2xl font-semibold">{pendingCount}</div>
          </div>
          <Users className="h-8 w-8 text-warning/30" />
        </Card>
        <Card className="p-5 flex items-center justify-between border-l-4 border-l-success/50">
          <div>
            <div className="text-xs text-muted-foreground">Completed Goals</div>
            <div className="mt-1 text-2xl font-semibold">{completedCount}</div>
          </div>
          <Activity className="h-8 w-8 text-success/30" />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-card to-muted/10">
          <h2 className="text-sm font-semibold mb-6">Team Progress Overview</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Completed', count: completedCount },
                { name: 'In Progress', count: teamGoals.length - completedCount - pendingCount },
                { name: 'Pending Review', count: pendingCount }
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <Tooltip cursor={{ fill: 'var(--color-muted)' }} contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)' }} />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold mb-4">Your Team</h2>
          <div className="space-y-4">
            {directReports.map(member => {
              const memberGoals = goals.filter(g => g.user_id === member.id);
              const completed = memberGoals.filter(g => g.progress_percentage === 100 || g.approval_status === 'Locked').length;
              const total = memberGoals.length;
              const progressPct = total > 0 ? (completed / total) * 100 : 0;

              return (
                <div key={member.id} className="flex flex-col gap-2 border-b border-border/50 pb-3 last:border-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{member.full_name}</div>
                      <div className="text-xs text-muted-foreground">{member.designation}</div>
                    </div>
                    <div className="text-xs font-semibold text-right">
                      {completed} / {total} goals
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={progressPct} className="h-1.5 flex-1" />
                    <span className="text-[10px] text-muted-foreground tabular-nums w-8 text-right">{Math.round(progressPct)}%</span>
                  </div>
                </div>
              );
            })}
            {directReports.length === 0 && (
              <div className="text-xs text-muted-foreground text-center py-4">No direct reports assigned.</div>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="text-sm font-semibold mb-6">Recent Team Activity</h2>
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="mt-0.5"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary"><CheckCircle2 className="h-4 w-4" /></div></div>
            <div>
              <p className="text-sm"><span className="font-medium">Employee Demo</span> submitted Q1 check-in for <strong>Ship GoalSet Enterprise MVP</strong></p>
              <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="mt-0.5"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-warning/10 text-warning"><Clock className="h-4 w-4" /></div></div>
            <div>
              <p className="text-sm"><span className="font-medium">Employee Demo</span> created a new goal sheet and sent it for approval</p>
              <p className="text-xs text-muted-foreground mt-1">Yesterday at 4:30 PM</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="mt-0.5"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-success/10 text-success"><Target className="h-4 w-4" /></div></div>
            <div>
              <p className="text-sm"><span className="font-medium">Admin Demo</span> published the FY26 Organizational OKRs</p>
              <p className="text-xs text-muted-foreground mt-1">3 days ago</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function AssignGoalDialog({ teamMembers }: { teamMembers: any[] }) {
  const { addGoal } = useAppStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    userId: "",
    title: "",
    category: "Team OKR",
    targetValue: 100,
    weightage: 10,
  });

  const submit = () => {
    if (!form.userId) return toast.error("Please select a team member");
    if (!form.title.trim()) return toast.error("Title is required");
    
    addGoal({
      id: Math.random().toString(),
      user_id: form.userId,
      thrust_area: "Delivery",
      category: form.category,
      priority: "High",
      title: form.title,
      description: "Assigned by Manager",
      uom: "MIN" as any,
      target_value: form.targetValue,
      weightage: form.weightage,
      start_date: "2024-01-01",
      end_date: "2024-12-31",
      cycle_year: 'FY26',
      approval_status: 'Approved',
      progress_percentage: 0,
      manager_feedback: null,
      created_at: new Date().toISOString()
    });
    
    toast.success("Goal successfully assigned to team member");
    setOpen(false);
    setForm({ ...form, title: "" });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary"><Plus className="h-4 w-4 mr-2" /> Assign Team Goal</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader><DialogTitle>Assign Goal to Team Member</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-1.5"><Label>Assign To</Label>
            <Select value={form.userId} onValueChange={(v) => setForm({ ...form, userId: v })}>
              <SelectTrigger><SelectValue placeholder="Select team member" /></SelectTrigger>
              <SelectContent>
                {teamMembers.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Goal Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Complete advanced React training" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Target</Label><Input type="number" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Weightage (%)</Label><Input type="number" value={form.weightage} onChange={(e) => setForm({ ...form, weightage: Number(e.target.value) })} /></div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>Assign Goal</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

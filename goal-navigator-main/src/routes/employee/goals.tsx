import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import type { UoM } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Trash2, Send, CheckCircle2, AlertCircle, MoreHorizontal, Pencil } from "lucide-react";

export const Route = createFileRoute("/employee/goals")({
  beforeLoad: () => {
    if (!useAppStore.getState().currentUser) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Goal Sheet — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <GoalSheetPage />
    </AppLayout>
  ),
});

const STATUS_COLORS: Record<string, string> = {
  Draft: "bg-muted text-muted-foreground",
  Submitted: "bg-warning/15 text-warning-foreground border border-warning/30",
  Rework: "bg-destructive/15 text-destructive border border-destructive/30",
  Approved: "bg-success/15 text-success border border-success/30",
  Locked: "bg-primary/10 text-primary border border-primary/30",
};

function GoalSheetPage() {
  const { currentUser, goals, updateGoal, removeGoal } = useAppStore();
  const userGoals = goals.filter(g => g.user_id === currentUser?.id);

  const submitSheet = () => {
    userGoals.forEach(g => updateGoal(g.id, { approval_status: 'Submitted' }));
    toast.success("Goal sheet sent to your manager for approval");
  };

  const totalWeight = useMemo(() => userGoals.reduce((a, g) => a + Number(g.weightage), 0), [userGoals]);
  const minWeightOk = userGoals.every((g) => Number(g.weightage) >= 10);
  const countOk = userGoals.length <= 8 && userGoals.length > 0;
  const totalOk = totalWeight === 100;
  const valid = minWeightOk && countOk && totalOk;
  
  const currentStatus = userGoals.length > 0 ? userGoals[0].approval_status : "Draft";
  const cycleYear = "FY26";
  const locked = currentStatus === "Approved" || currentStatus === "Locked" || currentStatus === "Submitted";

  const handleSubmit = () => {
    if (!valid) return toast.error("Fix validation errors before submitting");
    submitSheet();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Cycle {cycleYear}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Goal sheet</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Plan up to 8 goals. Total weightage must equal 100, with each goal at 10 or above.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLORS[currentStatus] || STATUS_COLORS['Draft']}`}>
            {currentStatus}
          </span>
          <NewGoalDialog userProfile={currentUser} />
          <Button onClick={handleSubmit} disabled={!valid || locked}>
            <Send className="h-3.5 w-3.5 mr-2" />
            Submit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ValidationCard label="Total weightage" value={`${totalWeight} / 100`} ok={totalOk} />
        <ValidationCard label="Min weight per goal" value="≥ 10" ok={minWeightOk || userGoals.length === 0} />
        <ValidationCard label="Goal count" value={`${userGoals.length} / 8`} ok={countOk} />
      </div>

      <div className="space-y-4">
        {userGoals.length === 0 && (
          <Card className="p-12 text-center border-dashed">
            <p className="text-sm text-muted-foreground mb-4">No goals yet. Add your first goal to get started.</p>
            <NewGoalDialog userProfile={currentUser} />
          </Card>
        )}
        {userGoals.map((g) => (
          <Card key={g.id} className="p-6 bg-card border border-border/60 shadow-sm relative group transition-all hover:shadow-md">
            <div className="pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-[10px]">{g.category || g.thrust_area}</Badge>
                <Badge variant={g.priority === 'High' || g.priority === 'Critical' ? 'destructive' : 'secondary'} className="text-[10px] font-mono">{g.priority}</Badge>
                <Badge variant="secondary" className="text-[10px] font-mono">{g.uom}</Badge>
                {g.start_date && g.end_date && (
                  <span className="text-[11px] text-muted-foreground">{g.start_date} to {g.end_date}</span>
                )}
              </div>
              <h3 className="mt-3 text-base font-semibold">{g.title}</h3>
              {g.description && <p className="mt-1.5 text-sm text-muted-foreground">{g.description}</p>}
              
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-8 border-t border-border/40 pt-5">
                <div>
                  <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Target</Label>
                  <Input type="number" value={g.target_value} onChange={(e) => updateGoal(g.id, { target_value: Number(e.target.value) })} className="mt-1.5 h-9 bg-transparent" disabled={locked} />
                </div>
                <div>
                  <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Weightage (%)</Label>
                  <Input type="number" value={g.weightage} onChange={(e) => updateGoal(g.id, { weightage: Number(e.target.value) })} className={`mt-1.5 h-9 bg-transparent ${g.weightage < 10 ? "border-destructive focus-visible:ring-destructive" : ""}`} disabled={locked} />
                </div>
                <div>
                  <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Progress</Label>
                  <div className="mt-3.5 flex items-center gap-3">
                    <Progress value={g.progress_percentage || 0} className="h-2 flex-1" />
                    <span className="text-sm font-bold tabular-nums w-10 text-right">{g.progress_percentage || 0}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute top-5 right-5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {!locked && (
                <>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => removeGoal(g.id)} className="h-8 w-8 text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
              {locked && (
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ValidationCard({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <Card className={`flex items-center justify-between p-4 ${ok ? 'border-success/20 bg-success/5' : 'border-destructive/20 bg-destructive/5'}`}>
      <div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="mt-0.5 text-sm font-semibold">{value}</div>
      </div>
      {ok ? <CheckCircle2 className="h-5 w-5 text-success" /> : <AlertCircle className="h-5 w-5 text-destructive" />}
    </Card>
  );
}

function NewGoalDialog({ userProfile }: { userProfile: any }) {
  const { addGoal } = useAppStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    thrustArea: "Delivery",
    category: "",
    priority: "Medium",
    title: "",
    description: "",
    uom: "MIN" as UoM,
    targetValue: 100,
    weightage: 10,
    startDate: "2024-01-01",
    endDate: "2024-12-31"
  });

  const submit = () => {
    if (!form.title.trim()) return toast.error("Title is required");
    
    addGoal({
      id: Math.random().toString(),
      user_id: userProfile?.id,
      thrust_area: form.thrustArea,
      category: form.category || form.thrustArea,
      priority: form.priority as any,
      title: form.title,
      description: form.description,
      uom: form.uom,
      target_value: form.targetValue,
      weightage: form.weightage,
      start_date: form.startDate || null,
      end_date: form.endDate || null,
      cycle_year: 'FY26',
      approval_status: 'Draft',
      progress_percentage: 0,
      manager_feedback: null,
      created_at: new Date().toISOString()
    });
    
    toast.success("Goal added to draft");
    setOpen(false);
    setForm({ ...form, title: "", description: "" });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><Plus className="h-3.5 w-3.5 mr-2" />Add goal</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>New Enterprise Goal</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Thrust area</Label><Select value={form.thrustArea} onValueChange={(v) => setForm({ ...form, thrustArea: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Delivery", "Quality", "Innovation", "People", "Customer"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>Unit of measure</Label><Select value={form.uom} onValueChange={(v) => setForm({ ...form, uom: v as UoM })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MIN">MIN — Higher is better</SelectItem><SelectItem value="MAX">MAX — Lower is better</SelectItem><SelectItem value="TIMELINE">TIMELINE — Deadline-based</SelectItem><SelectItem value="ZERO">ZERO — Zero-incident</SelectItem></SelectContent></Select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Sales, Technical" /></div>
            <div className="space-y-1.5"><Label>Priority</Label><Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Low">Low</SelectItem><SelectItem value="Medium">Medium</SelectItem><SelectItem value="High">High</SelectItem><SelectItem value="Critical">Critical</SelectItem></SelectContent></Select></div>
          </div>
          <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Achieve 95% on-time delivery" /></div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Target value</Label><Input type="number" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Weightage (%)</Label><Input type="number" value={form.weightage} onChange={(e) => setForm({ ...form, weightage: Number(e.target.value) })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
        </div>
        <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit}>Create Goal</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

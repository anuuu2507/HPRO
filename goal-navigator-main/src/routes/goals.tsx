import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { goalProgress } from "@/lib/progress";
import type { UoM } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Trash2, Send, CheckCircle2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/goals")({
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
  const { profile } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGoals();
  }, [profile]);

  const fetchGoals = async () => {
    if (!profile) return;
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: true });
        
      if (error) throw error;
      setGoals(data || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load goals");
    } finally {
      setLoading(false);
    }
  };

  const removeGoal = async (id: string) => {
    try {
      const { error } = await supabase.from('goals').delete().eq('id', id);
      if (error) throw error;
      setGoals(goals.filter(g => g.id !== id));
      toast.success("Goal removed");
    } catch (err: any) {
      toast.error(err.message || "Failed to remove goal");
    }
  };

  const updateGoal = async (id: string, patch: any) => {
    try {
      const { error } = await supabase.from('goals').update(patch).eq('id', id);
      if (error) throw error;
      setGoals(goals.map(g => g.id === id ? { ...g, ...patch } : g));
    } catch (err: any) {
      toast.error(err.message || "Failed to update goal");
    }
  };

  const submitSheet = async () => {
    try {
      const { error } = await supabase
        .from('goals')
        .update({ approval_status: 'Submitted', submitted_at: new Date().toISOString() })
        .eq('user_id', profile?.id)
        .eq('approval_status', 'Draft');
        
      if (error) throw error;
      fetchGoals();
      toast.success("Goal sheet sent to your manager for approval");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit goal sheet");
    }
  };

  const totalWeight = useMemo(() => goals.reduce((a, g) => a + Number(g.weightage), 0), [goals]);
  const minWeightOk = goals.every((g) => Number(g.weightage) >= 10);
  const countOk = goals.length <= 8 && goals.length > 0;
  const totalOk = totalWeight === 100;
  const valid = minWeightOk && countOk && totalOk;
  
  // Determine overall status based on the first goal for simplicity, or Draft if none.
  const currentStatus = goals.length > 0 ? goals[0].approval_status : "Draft";
  const cycleYear = "FY26"; // Hardcoded or fetched from config
  const locked = currentStatus === "Approved" || currentStatus === "Locked" || currentStatus === "Submitted";

  const handleSubmit = () => {
    if (!valid) return toast.error("Fix validation errors before submitting");
    submitSheet();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">
            Cycle {cycleYear}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Goal sheet</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Plan up to 8 goals. Total weightage must equal 100, with each goal at 10 or above.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLORS[currentStatus] || STATUS_COLORS['Draft']}`}>
            {currentStatus}
          </span>
          <NewGoalDialog onGoalAdded={fetchGoals} userProfile={profile} />
          <Button onClick={handleSubmit} disabled={!valid || locked}>
            <Send className="h-3.5 w-3.5" />
            Submit for approval
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ValidationCard label="Total weightage" value={`${totalWeight} / 100`} ok={totalOk} />
        <ValidationCard label="Min weight per goal" value="≥ 10" ok={minWeightOk} />
        <ValidationCard label="Goal count" value={`${goals.length} / 8`} ok={countOk} />
      </div>

      <div className="space-y-3">
        {goals.length === 0 && (
          <Card className="p-12 text-center text-sm text-muted-foreground">
            No goals yet. Add your first goal to get started.
          </Card>
        )}
        {goals.map((g) => (
          <Card key={g.id} className="p-5">
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">{g.category || g.thrust_area}</Badge>
                  <Badge variant={g.priority === 'High' || g.priority === 'Critical' ? 'destructive' : 'secondary'} className="text-[10px] font-mono">{g.priority || 'Medium'}</Badge>
                  <Badge variant="secondary" className="text-[10px] font-mono">{g.uom}</Badge>
                  {g.start_date && g.end_date && (
                    <span className="text-[11px] text-muted-foreground">{new Date(g.start_date).toLocaleDateString()} - {new Date(g.end_date).toLocaleDateString()}</span>
                  )}
                </div>
                <h3 className="mt-2 text-sm font-semibold">{g.title}</h3>
                {g.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{g.description}</p>
                )}
                <div className="mt-4 grid gap-4 sm:grid-cols-3 max-w-md">
                  <div>
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Target</Label>
                    <Input
                      type="number"
                      value={g.target_value}
                      onChange={(e) => updateGoal(g.id, { target_value: Number(e.target.value) })}
                      className="mt-1 h-8 text-sm"
                      disabled={locked}
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Weightage</Label>
                    <Input
                      type="number"
                      value={g.weightage}
                      onChange={(e) => updateGoal(g.id, { weightage: Number(e.target.value) })}
                      className={`mt-1 h-8 text-sm ${g.weightage < 10 ? "border-destructive" : ""}`}
                      disabled={locked}
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Progress</Label>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={Math.min(100, 0 /*goalProgress(g)*/)} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium tabular-nums">{Math.round(0 /*goalProgress(g)*/)}%</span>
                    </div>
                  </div>
                </div>
              </div>
              {!locked && (
                <Button variant="ghost" size="sm" onClick={() => removeGoal(g.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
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
    <Card className="flex items-center justify-between p-4">
      <div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="mt-0.5 text-sm font-semibold">{value}</div>
      </div>
      {ok ? (
        <CheckCircle2 className="h-4 w-4 text-success" />
      ) : (
        <AlertCircle className="h-4 w-4 text-destructive" />
      )}
    </Card>
  );
}

function NewGoalDialog({ onGoalAdded, userProfile }: { onGoalAdded: () => void, userProfile: any }) {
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
    startDate: "",
    endDate: ""
  });

  const submit = async () => {
    if (!form.title.trim()) return toast.error("Title is required");
    
    try {
      const { error } = await supabase.from('goals').insert({
        user_id: userProfile?.id,
        thrust_area: form.thrustArea,
        category: form.category || form.thrustArea,
        priority: form.priority,
        title: form.title,
        description: form.description,
        uom: form.uom,
        target_value: form.targetValue,
        weightage: form.weightage,
        start_date: form.startDate || null,
        end_date: form.endDate || null,
        cycle_year: 'FY26',
        approval_status: 'Draft'
      });
      if (error) throw error;
      
      toast.success("Goal added to draft");
      onGoalAdded();
      setOpen(false);
      setForm({ ...form, title: "", description: "" });
    } catch (err: any) {
      toast.error(err.message || "Failed to add goal");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-3.5 w-3.5" />
          Add goal
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New goal</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Thrust area</Label>
              <Select value={form.thrustArea} onValueChange={(v) => setForm({ ...form, thrustArea: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Delivery", "Quality", "Innovation", "People", "Customer"].map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Unit of measure</Label>
              <Select value={form.uom} onValueChange={(v) => setForm({ ...form, uom: v as UoM })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MIN">MIN — Higher is better</SelectItem>
                  <SelectItem value="MAX">MAX — Lower is better</SelectItem>
                  <SelectItem value="TIMELINE">TIMELINE — Deadline-based</SelectItem>
                  <SelectItem value="ZERO">ZERO — Zero-incident</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Sales, Technical" />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Achieve 95% on-time delivery" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Target value</Label>
              <Input type="number" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })} />
            </div>
            <div className="space-y-1.5">
              <Label>Weightage (%)</Label>
              <Input type="number" value={form.weightage} onChange={(e) => setForm({ ...form, weightage: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start Date</Label>
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>End Date</Label>
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit}>Add goal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

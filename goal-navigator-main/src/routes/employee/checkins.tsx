import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { computeProgress } from "@/lib/progress";
import type { Quarter, CheckinStatus } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Save, Paperclip, UploadCloud } from "lucide-react";

export const Route = createFileRoute("/employee/checkins")({
  beforeLoad: () => {
    if (!useAppStore.getState().currentUser) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Quarterly Check-ins — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <CheckinsPage />
    </AppLayout>
  ),
});

function CheckinsPage() {
  const { currentUser, goals, updates } = useAppStore();
  const [quarter, setQuarter] = useState<Quarter>("Q1");
  
  const userGoals = goals.filter(g => g.user_id === currentUser?.id).map(g => ({
    ...g,
    updates: updates.filter(u => u.goal_id === g.id)
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Cycle FY26</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Quarterly check-ins</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Record actuals and progress notes. Updates flow to your manager in real time.
        </p>
      </div>

      <Tabs value={quarter} onValueChange={(v) => setQuarter(v as Quarter)}>
        <TabsList>
          {(["Q1", "Q2", "Q3", "Q4"] as Quarter[]).map((q) => (
            <TabsTrigger key={q} value={q}>{q}</TabsTrigger>
          ))}
        </TabsList>
        {(["Q1", "Q2", "Q3", "Q4"] as Quarter[]).map((q) => (
          <TabsContent key={q} value={q} className="mt-6 space-y-4">
            {userGoals.length === 0 && (
               <Card className="p-12 text-center text-sm text-muted-foreground border-dashed">
                 No goals to check in.
               </Card>
            )}
            {userGoals.map((g) => (
              <CheckinCard key={g.id} goal={g} quarter={q} />
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function CheckinCard({ goal, quarter }: { goal: any; quarter: Quarter }) {
  const { addUpdate, updateGoal } = useAppStore();
  const u = goal.updates?.find((x: any) => x.quarter === quarter) || {
    planned_target: goal.target_value,
    actual_achievement: null,
    status: "Not Started",
    update_message: "",
    attachment_url: null
  };

  const [actual, setActual] = useState<string>(u.actual_achievement?.toString() ?? "");
  const [status, setStatus] = useState<CheckinStatus>(u.status);
  const [updateMessage, setUpdateMessage] = useState(u.update_message || "");
  const [attachmentUrl, setAttachmentUrl] = useState(u.attachment_url || "");
  const [saving, setSaving] = useState(false);

  const livePreview = actual === "" ? 0 : computeProgress(goal.uom, Number(u.planned_target) || Number(goal.target_value), Number(actual));

  const save = () => {
    setSaving(true);
    setTimeout(() => {
      addUpdate({
        goal_id: goal.id,
        quarter,
        planned_target: Number(u.planned_target) || Number(goal.target_value),
        actual_achievement: actual === "" ? null : Number(actual),
        status,
        update_message: updateMessage,
        attachment_url: attachmentUrl || null,
        progress_added: livePreview
      });
      
      updateGoal(goal.id, { progress_percentage: livePreview });
      
      toast.success(`${goal.title.slice(0, 30)}… ${quarter} check-in saved`);
      setSaving(false);
    }, 400); // simulate network
  };

  return (
    <Card className="p-5 shadow-sm border-border/50">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px]">{goal.category}</Badge>
            <Badge variant="secondary" className="text-[10px] font-mono">{goal.uom}</Badge>
            <span className="text-[11px] text-muted-foreground">Weight {goal.weightage}%</span>
          </div>
          <h3 className="mt-2 text-sm font-semibold">{goal.title}</h3>
          <div className="mt-1 text-xs text-muted-foreground">
            Annual target: {goal.target_value} · Quarter plan: {u.planned_target || goal.target_value}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Score</div>
          <div className="mt-0.5 text-2xl font-bold tabular-nums text-primary">{Math.round(livePreview)}%</div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-border/40 pt-5">
        <div>
          <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">{goal.uom === "TIMELINE" ? "Days vs deadline" : "Actual achievement"}</Label>
          <Input type="number" value={actual} onChange={(e) => setActual(e.target.value)} placeholder={goal.uom === "ZERO" ? "0" : "—"} className="mt-1.5 h-9 bg-transparent" />
        </div>
        <div>
          <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as CheckinStatus)}>
            <SelectTrigger className="mt-1.5 h-9 bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Not Started">Not Started</SelectItem>
              <SelectItem value="On Track">On Track</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Progress</Label>
          <div className="mt-3.5 flex items-center gap-3">
            <Progress value={Math.min(100, livePreview)} className="h-2 flex-1" />
            <span className="text-sm font-bold tabular-nums w-10 text-right">{Math.round(livePreview)}%</span>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Progress Notes</Label>
        <Textarea value={updateMessage} onChange={(e) => setUpdateMessage(e.target.value)} rows={2} placeholder="Highlight wins, blockers, or asks for your manager…" className="bg-transparent" />
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t border-border/40 pt-5">
        <div className="space-y-2 w-full max-w-xs">
          <Label className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wide">Proof / Attachment</Label>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Input type="file" id={`file-${goal.id}-${quarter}`} className="sr-only" onChange={(e) => setAttachmentUrl("mock-url")} />
              <Label htmlFor={`file-${goal.id}-${quarter}`} className="flex items-center justify-center gap-2 h-9 px-4 rounded-md border border-input bg-transparent shadow-sm text-sm font-medium hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors">
                <UploadCloud className="h-4 w-4" />
                Upload File
              </Label>
            </div>
            {attachmentUrl && (
              <a href="#" onClick={(e)=>e.preventDefault()} className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline bg-primary/5 px-2 py-1 rounded">
                <Paperclip className="h-3.5 w-3.5" /> Attached
              </a>
            )}
          </div>
        </div>
        <Button onClick={save} disabled={saving} className="sm:w-auto w-full">
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving..." : "Save check-in"}
        </Button>
      </div>
    </Card>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { useEffect } from "react";
import { computeProgress } from "@/lib/progress";
import { uploadFile } from "@/lib/storage";
import type { Quarter, CheckinStatus } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Save, UploadCloud, Paperclip } from "lucide-react";

export const Route = createFileRoute("/checkins")({
  head: () => ({ meta: [{ title: "Quarterly Check-ins — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <CheckinsPage />
    </AppLayout>
  ),
});

function CheckinsPage() {
  const { profile } = useAuth();
  const [quarter, setQuarter] = useState<Quarter>("Q1");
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
        .select('*, updates:goal_updates(*)')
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

  const cycleYear = "FY26";

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading check-ins...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">
          Cycle {cycleYear}
        </div>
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
            {goals.length === 0 && (
               <Card className="p-12 text-center text-sm text-muted-foreground">
                 No goals to check in.
               </Card>
            )}
            {goals.map((g) => (
              <CheckinCard key={g.id} goal={g} quarter={q} onSaved={fetchGoals} />
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function CheckinCard({ goal, quarter, onSaved }: { goal: any; quarter: Quarter; onSaved: () => void }) {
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
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const livePreview =
    actual === "" ? 0 : computeProgress(goal.uom, Number(u.planned_target) || Number(goal.target_value), Number(actual));

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        goal_id: goal.id,
        quarter,
        planned_target: Number(u.planned_target) || Number(goal.target_value),
        actual_achievement: actual === "" ? null : Number(actual),
        status,
        update_message: updateMessage,
        attachment_url: attachmentUrl || null
      };

      if (u.id) {
        await supabase.from('goal_updates').update(payload).eq('id', u.id);
      } else {
        await supabase.from('goal_updates').insert(payload);
      }
      
      toast.success(`${goal.title.slice(0, 30)}… ${quarter} check-in saved`);
      onSaved();
    } catch (err: any) {
      toast.error(err.message || "Failed to save check-in");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px]">{goal.thrust_area}</Badge>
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
          <div className="mt-0.5 text-xl font-semibold tabular-nums">{Math.round(livePreview)}%</div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {goal.uom === "TIMELINE" ? "Days vs deadline" : "Actual achievement"}
          </Label>
          <Input
            type="number"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder={goal.uom === "ZERO" ? "0" : "—"}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as CheckinStatus)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Not Started">Not Started</SelectItem>
              <SelectItem value="On Track">On Track</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Progress</Label>
          <div className="mt-2.5">
            <Progress value={Math.min(100, livePreview)} className="h-1.5" />
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Progress Notes</Label>
        <Textarea
          value={updateMessage}
          onChange={(e) => setUpdateMessage(e.target.value)}
          rows={2}
          placeholder="Highlight wins, blockers, or asks for your manager…"
        />
      </div>

      <div className="mt-4 space-y-1.5">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Proof / Attachment</Label>
        <div className="flex items-center gap-3">
          <Input 
            type="file" 
            className="w-full max-w-xs cursor-pointer"
            onChange={async (e) => {
              if (e.target.files && e.target.files[0]) {
                setUploading(true);
                try {
                  const url = await uploadFile('attachments', e.target.files[0]);
                  setAttachmentUrl(url);
                  toast.success("File uploaded to storage");
                } catch (err: any) {
                  toast.error("Failed to upload: " + err.message);
                } finally {
                  setUploading(false);
                }
              }
            }}
            disabled={uploading}
          />
          {uploading && <span className="text-xs text-muted-foreground animate-pulse">Uploading...</span>}
          {attachmentUrl && !uploading && (
            <a href={attachmentUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
              <Paperclip className="h-3.5 w-3.5" /> View Attached Proof
            </a>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button size="sm" onClick={save} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save check-in"}
        </Button>
      </div>
    </Card>
  );
}

import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ArrowRight, ClipboardList, Clock, Target, TrendingUp } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

export const Route = createFileRoute("/employee/dashboard")({
  beforeLoad: () => {
    if (!useAppStore.getState().currentUser) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ title: "Employee Dashboard — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <EmployeeDashboard />
    </AppLayout>
  ),
});

function EmployeeDashboard() {
  const { currentUser, goals } = useAppStore();
  const userGoals = goals.filter(g => g.user_id === currentUser?.id);

  const totalWeight = userGoals.reduce((acc, g) => acc + Number(g.weightage), 0) || 1;
  const overall = userGoals.length > 0 ? (userGoals.reduce((acc, g) => acc + (g.progress_percentage || 0), 0) / userGoals.length) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Welcome back</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Hi, {currentUser?.full_name?.split(" ")[0] || 'User'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here is an overview of your active performance goals.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={TrendingUp} label="Overall progress" value={`${Math.round(overall)}%`} hint="Cycle FY26" />
        <StatCard icon={Target} label="Active goals" value={String(userGoals.length)} hint="Across your thrust areas" />
        <StatCard 
          icon={ClipboardList} 
          label="Sheet status" 
          valueClassName="text-lg mt-3.5"
          value={
            userGoals.length > 0 && userGoals[0].approval_status === 'Approved'
              ? <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-sm py-1">Approved</Badge>
              : <Badge variant="secondary" className="text-sm py-1">{userGoals.length > 0 ? userGoals[0].approval_status : 'Draft'}</Badge>
          } 
        />
        <StatCard icon={Clock} label="Next check-in" value="Q2 · Jul" hint="Window opens in 8 weeks" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-card to-muted/20">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Quarterly progress trend</h2>
              <p className="text-xs text-muted-foreground">Simulated trend based on hackathon data</p>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px]">FY26</Badge>
          </div>
          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{q:'Q1',s:20},{q:'Q2',s:50},{q:'Q3',s:75},{q:'Q4',s:overall}]} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="q" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "var(--color-card)", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="s" stroke="var(--color-primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold">Your goals</h2>
          <div className="mt-4 space-y-3">
            {userGoals.slice(0, 3).map((g) => {
              const p = g.progress_percentage || 0;
              return (
                <div key={g.id} className="flex flex-col gap-2 rounded-lg border border-border/50 bg-muted/10 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 text-[10px]">{g.category}</Badge>
                    <Badge variant="secondary" className={
                      g.priority === 'Critical' ? 'bg-destructive/10 text-destructive border border-destructive/20' 
                      : g.priority === 'High' ? 'bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-100'
                      : 'text-[10px]'
                    }>{g.priority}</Badge>
                  </div>
                  <div className="truncate text-sm font-medium">{g.title}</div>
                  <div className="flex items-center gap-3">
                    <Progress value={p} className="h-1.5 flex-1" />
                    <span className="text-xs font-medium tabular-nums">{Math.round(p)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
          <Button asChild variant="outline" size="sm" className="mt-4 w-full">
            <Link to="/employee/goals">Open goal sheet <ArrowRight className="h-3 w-3 ml-2" /></Link>
          </Button>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, valueClassName }: { icon: any; label: string; value: React.ReactNode; hint?: string; valueClassName?: string }) {
  return (
    <Card className="p-5 border-l-4 border-l-primary/50 hover:border-l-primary transition-colors flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-primary/70" />
        </div>
        <div className={`mt-3 text-2xl font-bold tracking-tight ${valueClassName || ''}`}>{value}</div>
      </div>
      {hint && <div className="mt-2 text-[11px] text-muted-foreground">{hint}</div>}
    </Card>
  );
}

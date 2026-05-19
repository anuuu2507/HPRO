import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — GoalSet" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { login } = useAppStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("123456"); // Pre-fill password for demo
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (loginEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      login(loginEmail);
      const user = useAppStore.getState().currentUser;
      const targetRoute = user?.role === 'HR/Admin' ? '/admin/dashboard' 
                        : user?.role === 'Manager' ? '/manager/dashboard' 
                        : '/employee/dashboard';
      
      router.invalidate().then(() => {
        navigate({ to: targetRoute });
      });
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin(email);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground text-sm font-bold">G</div>
            <span className="font-semibold tracking-tight">GoalSet</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in to your portal</h1>
          <p className="mt-2 text-sm text-muted-foreground">Welcome back! Please enter your details.</p>
          
          {error && <div className="mt-4 p-3 rounded-md bg-destructive/10 text-destructive text-sm">{error}</div>}

          <div className="mt-8 grid grid-cols-3 gap-2">
            <Button variant="outline" size="sm" onClick={() => handleLogin('employee@svecw.edu.in')} className="text-xs">
              Demo Employee
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleLogin('manager@svecw.edu.in')} className="text-xs">
              Demo Manager
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleLogin('admin@svecw.edu.in')} className="text-xs">
              Demo Admin
            </Button>
          </div>

          <div className="relative mt-6">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">Or continue with</span></div>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="employee@svecw.edu.in" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
      <div className="hidden lg:flex relative items-center justify-center overflow-hidden bg-accent/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,oklch(0.46_0.18_271/0.18),transparent_60%)]" />
        <div className="relative max-w-md p-12">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="text-xs text-muted-foreground">FY26 · Q1</div>
            <div className="mt-1 text-lg font-semibold">Platform v3 release</div>
            <div className="mt-4 h-2 w-full rounded-full bg-secondary">
              <div className="h-2 rounded-full bg-primary" style={{ width: "72%" }} />
            </div>
            <div className="mt-3 flex justify-between text-xs text-muted-foreground">
              <span>72% complete</span>
              <span>On track</span>
            </div>
          </div>
          <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
            Plan goals, run quarterly check-ins, and stay aligned with your
            manager — all in one portal.
          </p>
        </div>
      </div>
    </div>
  );
}

import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { LogOut, LayoutDashboard, Target, CalendarCheck2, History, Users, Activity, FileText, User as UserIcon, Mail, Phone, Briefcase, Building } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppStore } from "@/lib/store";
import { useState } from "react";

type NavItem = { to: string; label: string; icon: any; roles: string[] };

const navItems: NavItem[] = [
  // Employee routes
  { to: "/employee/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["Employee"] },
  { to: "/employee/goals", label: "My Goals", icon: Target, roles: ["Employee"] },
  { to: "/employee/checkins", label: "Check-ins", icon: CalendarCheck2, roles: ["Employee"] },
  { to: "/employee/history", label: "History", icon: History, roles: ["Employee"] },
  
  // Manager routes
  { to: "/manager/dashboard", label: "Team Dashboard", icon: LayoutDashboard, roles: ["Manager"] },
  { to: "/manager/approvals", label: "Pending Approvals", icon: FileText, roles: ["Manager"] },
  { to: "/employee/goals", label: "My Goals", icon: Target, roles: ["Manager"] }, // Managers have their own goals
  { to: "/employee/checkins", label: "Check-ins", icon: CalendarCheck2, roles: ["Manager"] },
  
  // Admin routes
  { to: "/admin/dashboard", label: "Admin Dashboard", icon: LayoutDashboard, roles: ["HR/Admin"] },
  { to: "/admin/users", label: "User Management", icon: Users, roles: ["HR/Admin"] },
  { to: "/employee/history", label: "Audit Logs", icon: History, roles: ["HR/Admin"] }, // Reusing for demo
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const loc = useLocation();

  useEffect(() => {
    if (!loading && !profile) navigate({ to: "/login" });
  }, [profile, loading, navigate]);

  if (loading || !profile) return null;

  const handleLogout = async () => {
    await signOut();
    router.invalidate().then(() => {
      navigate({ to: "/login" });
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground text-xs font-bold">G</div>
              <span className="text-sm font-semibold tracking-tight">GoalSet</span>
            </Link>
            <nav className="flex items-center gap-1">
              {navItems
                .filter((n) => !profile || n.roles.includes(profile.role || "Employee"))
                .map((n) => {
                  const active = loc.pathname === n.to;
                  return (
                    <Link
                      key={n.to}
                      to={n.to}
                      className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${
                        active
                          ? "bg-accent text-accent-foreground font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                      }`}
                    >
                      <n.icon className="h-3.5 w-3.5" />
                      {n.label}
                    </Link>
                  );
                })}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              <span className="font-medium">FY26</span>
              <span className="text-muted-foreground">· Q1 window open</span>
            </div>
            <ProfileDialog profile={profile} />
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
      <Toaster />
    </div>
  );
}

function ProfileDialog({ profile }: { profile: any }) {
  const { updateUser } = useAppStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    email: profile?.email || "",
    department: profile?.department || "",
    designation: profile?.designation || "",
    phone: profile?.phone || "",
  });

  const handleSave = () => {
    updateUser(profile.id, {
      full_name: form.full_name,
      email: form.email,
      department: form.department,
      designation: form.designation,
      phone: form.phone,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 text-left hover:bg-accent/50 p-1.5 rounded-lg transition-colors border border-transparent hover:border-border cursor-pointer outline-none">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
            {profile?.full_name ? profile.full_name.split(" ").map((p: string) => p[0]).join("").substring(0,2).toUpperCase() : 'U'}
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="text-xs font-semibold text-foreground">{profile?.full_name || profile?.email}</div>
            <div className="text-[10px] text-muted-foreground">{profile?.role || 'Employee'}</div>
          </div>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl">Profile Settings</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex justify-center mb-2">
             <div className="relative group cursor-pointer">
               <div className="grid h-20 w-20 place-items-center rounded-full bg-primary/10 text-primary text-2xl font-bold border-4 border-background shadow-inner transition-all group-hover:opacity-80">
                {form.full_name ? form.full_name.split(" ").map((p: string) => p[0]).join("").substring(0,2).toUpperCase() : 'U'}
              </div>
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-[10px] text-white font-medium">Change</span>
              </div>
            </div>
          </div>
          <div className="grid gap-3">
            <div className="relative">
              <UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="name" value={form.full_name} onChange={(e) => setForm({...form, full_name: e.target.value})} className="pl-9 bg-transparent" placeholder="Full Name" />
            </div>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="email" type="email" value={form.email} readOnly className="pl-9 bg-muted/50 text-muted-foreground cursor-not-allowed" placeholder="Email Address" />
            </div>
            <div className="relative">
              <Building className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="department" value={form.department} readOnly className="pl-9 bg-muted/50 text-muted-foreground cursor-not-allowed" placeholder="Department (e.g. Engineering)" />
            </div>
            <div className="relative">
              <Briefcase className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="designation" value={form.designation} readOnly className="pl-9 bg-muted/50 text-muted-foreground cursor-not-allowed" placeholder="Designation (e.g. Software Engineer)" />
            </div>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="phone" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className="pl-9 bg-transparent" placeholder="Phone Number" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

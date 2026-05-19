## Goal Setting & Tracking Portal — Employee Prototype

A polished frontend-only demo (no backend) with realistic seeded data, ready to walk judges through the employee story end-to-end.

### Scope (Employee role only)
- Login screen (mock — any creds log you in as "Aarav Sharma, Software Engineer")
- Employee Dashboard
- Goal Sheet (create/edit/submit goals)
- Quarterly Check-ins (Q1–Q4 progress updates)
- Goal History (past cycles, read-only)

Manager/Admin roles are intentionally out of scope but stub buttons (e.g. "Submit for Approval") will simulate state transitions so the workflow feels alive.

### Pages & routes
```
/login                       Mock login
/                            Employee dashboard
/goals                       Current cycle goal sheet (CRUD + submit)
/goals/new                   Add a goal (modal or page)
/checkins                    Quarterly check-in entry
/history                     Past cycle goal sheets (read-only)
```
Top nav with user chip + cycle indicator ("FY26 · Q1 window open").

### Key UI components
- **Goal card**: thrust area chip, title, UoM badge (MIN/MAX/TIMELINE/ZERO), target, weightage, progress bar, status pill
- **Weightage meter**: live total of all goals (must equal 100, min 10 each, max 8 goals) with red/green validation
- **Status pills**: Draft / Submitted / Rework / Approved / Locked
- **Quarter tabs**: Q1 Q2 Q3 Q4 with planned vs actual inputs, computed progress score, comment box
- **Dashboard widgets**: Overall completion %, goals by status, upcoming check-in countdown, quarterly progress sparkline

### Mock data (seeded in-memory via Zustand + localStorage)
- 1 employee profile
- 1 active cycle (FY26)
- 4 sample goals across thrust areas (Delivery, Quality, Innovation, People), mix of UoM types, status = Approved so check-ins are demoable
- 2 past cycles for history
- Progress score auto-computed per UoM formula (MIN, MAX, TIMELINE, ZERO)

### Validation (client-side, matching spec)
- Sum of weightages = 100
- Each weightage ≥ 10
- Max 8 goals
- Inline error toasts + disabled submit until valid

### Visual style
Clean enterprise — light theme, neutral grays, single brand accent (deep indigo), Inter typography, generous spacing, subtle shadows, rounded-lg cards. No purple gradients, no AI-slop hero. Density similar to Linear/Notion.

### Tech notes (for you)
- TanStack Start (already set up), TanStack Router file-based routes
- Tailwind + shadcn/ui (already installed) — Card, Button, Input, Dialog, Tabs, Progress, Badge, Sonner toasts
- Zustand for in-memory state + localStorage persistence so refresh keeps demo state
- Recharts for the dashboard sparkline/progress widgets
- No Lovable Cloud, no Supabase, no server functions — pure client mock

### Demo flow (3 minutes)
1. Login → land on dashboard, see "1 goal needs Q1 check-in"
2. Open Goal Sheet, add a 5th goal, fix weightage to hit 100, click Submit → status flips to Submitted (with toast "Sent to your manager")
3. Open Check-ins → enter Q1 actuals on an approved goal → progress bar updates live
4. Back to dashboard → completion % moved
5. Visit History → show a locked past cycle

### Out of scope (call out in the demo)
Manager approval queue, admin cycle config, audit log viewer, real auth, real backend, email/Teams integrations. These are blueprinted but not built — easy to extend post-hackathon.

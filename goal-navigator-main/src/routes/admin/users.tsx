import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({
  beforeLoad: () => {
    const user = useAppStore.getState().currentUser;
    if (!user) throw redirect({ to: "/login" });
    if (user.role !== "HR/Admin") throw redirect({ to: "/employee/dashboard" });
  },
  head: () => ({ meta: [{ title: "User Management — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <AdminUsers />
    </AppLayout>
  ),
});

function AdminUsers() {
  const { users, updateUser } = useAppStore();

  const handleRoleChange = (userId: string, role: string) => {
    updateUser(userId, { role: role as any });
    toast.success("User role updated successfully");
  };

  const handleManagerChange = (userId: string, managerId: string) => {
    updateUser(userId, { manager_id: managerId === 'none' ? null : managerId });
    toast.success("Manager assigned successfully");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">User Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage roles, departments, and reporting lines for the organization.
        </p>
      </div>

      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-6 py-3 font-medium">Employee</th>
                <th className="px-6 py-3 font-medium">Department</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Reporting Manager</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-muted/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold">{u.full_name}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant="outline">{u.department || 'N/A'}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Select value={u.role} onValueChange={(val) => handleRoleChange(u.id, val)}>
                      <SelectTrigger className="w-[140px] h-9 text-xs bg-muted/20 border-border/60 shadow-sm hover:bg-accent focus:ring-1 focus:ring-primary transition-colors">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Employee">Employee</SelectItem>
                        <SelectItem value="Manager">Manager</SelectItem>
                        <SelectItem value="HR/Admin">HR/Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-6 py-4">
                    <Select value={u.manager_id || 'none'} onValueChange={(val) => handleManagerChange(u.id, val)}>
                      <SelectTrigger className="w-[190px] h-9 text-xs bg-muted/20 border-border/60 shadow-sm hover:bg-accent focus:ring-1 focus:ring-primary transition-colors">
                        <SelectValue placeholder="Assign Manager" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {users.filter(x => x.id !== u.id && (x.role === 'Manager' || x.role === 'HR/Admin')).map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

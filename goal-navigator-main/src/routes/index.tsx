import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard — GoalSet" }] }),
  component: () => (
    <AppLayout>
      <UnifiedDashboard />
    </AppLayout>
  ),
});

function UnifiedDashboard() {
  const { profile, loading } = useAuth();

  if (loading || !profile) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (profile.role === 'Manager') {
    return <Navigate to="/manager/dashboard" />;
  }

  if (profile.role === 'HR/Admin') {
    return <Navigate to="/admin/dashboard" />;
  }

  // Default to Employee Dashboard
  return <Navigate to="/employee/dashboard" />;
}

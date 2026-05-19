import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { toast } from 'sonner';

export function useRealtimeNotifications(onRefreshNeeded?: () => void) {
  const { profile } = useAuth();

  useEffect(() => {
    if (!profile) return;

    // Listen for new notifications
    const notifChannel = supabase.channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`
        },
        (payload) => {
          toast.message('New Notification', {
            description: payload.new.message,
          });
        }
      )
      // Listen for goal status updates (e.g. manager approved a goal)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'goals',
          filter: `user_id=eq.${profile.id}`
        },
        (payload) => {
          if (payload.old.approval_status !== payload.new.approval_status) {
            toast.success(`Goal status changed to ${payload.new.approval_status}`);
            if (onRefreshNeeded) onRefreshNeeded();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notifChannel);
    };
  }, [profile, onRefreshNeeded]);
}

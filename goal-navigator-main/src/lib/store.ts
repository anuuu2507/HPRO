import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile, Goal, QuarterlyUpdate } from './types';

interface AppState {
  users: UserProfile[];
  goals: Goal[];
  updates: QuarterlyUpdate[];
  currentUser: UserProfile | null;
  setCurrentUser: (user: UserProfile | null) => void;
  login: (email: string) => void;
  logout: () => void;
  
  // Actions
  addGoal: (goal: Goal) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  removeGoal: (id: string) => void;
  addUpdate: (update: QuarterlyUpdate) => void;
  updateUser: (id: string, patch: Partial<UserProfile>) => void;
}

const mockUsers: UserProfile[] = [
  {
    id: 'emp-1',
    full_name: 'Employee Demo',
    email: 'employee@svecw.edu.in',
    role: 'Employee',
    department: 'Engineering',
    designation: 'Software Engineer',
    manager_id: 'mgr-1',
    phone: null,
    profile_image: null,
    created_at: new Date().toISOString()
  },
  {
    id: 'mgr-1',
    full_name: 'Manager Demo',
    email: 'manager@svecw.edu.in',
    role: 'Manager',
    department: 'Engineering',
    designation: 'Engineering Manager',
    manager_id: 'admin-1',
    phone: null,
    profile_image: null,
    created_at: new Date().toISOString()
  },
  {
    id: 'admin-1',
    full_name: 'Admin Demo',
    email: 'admin@svecw.edu.in',
    role: 'HR/Admin',
    department: 'Human Resources',
    designation: 'HR Director',
    manager_id: null,
    phone: null,
    profile_image: null,
    created_at: new Date().toISOString()
  }
];

const mockGoals: Goal[] = [
  // Active goals (Employee Dashboard)
  {
    id: 'g-1', user_id: 'emp-1', thrust_area: 'Delivery', category: 'Engineering',
    title: 'Ship GoalSet Enterprise MVP', description: 'Complete the hackathon prototype on time',
    uom: 'MIN', target_value: 100, weightage: 40, priority: 'Critical', start_date: '2024-01-01', end_date: '2024-12-31',
    progress_percentage: 45, cycle_year: 'FY26', approval_status: 'Approved', manager_feedback: null, created_at: new Date(Date.now() - 864000000).toISOString()
  },
  {
    id: 'g-2', user_id: 'emp-1', thrust_area: 'Quality', category: 'QA',
    title: 'Maintain 0 critical bugs in production', description: 'Ensure system stability during Q2 rollouts',
    uom: 'ZERO', target_value: 0, weightage: 30, priority: 'High', start_date: '2024-01-01', end_date: '2024-12-31',
    progress_percentage: 100, cycle_year: 'FY26', approval_status: 'Approved', manager_feedback: null, created_at: new Date(Date.now() - 864000000).toISOString()
  },
  // Pending Approval (Manager Approvals Tab)
  {
    id: 'g-3', user_id: 'emp-1', thrust_area: 'Innovation', category: 'R&D',
    title: 'Implement AI-driven Code Reviews', description: 'Integrate LLM to automate PR reviews',
    uom: 'TIMELINE', target_value: 100, weightage: 30, priority: 'Medium', start_date: '2024-01-01', end_date: '2024-12-31',
    progress_percentage: 0, cycle_year: 'FY26', approval_status: 'Submitted', manager_feedback: null, created_at: new Date(Date.now() - 172800000).toISOString()
  },
  // Locked Goals (History Tab)
  {
    id: 'g-4', user_id: 'emp-1', thrust_area: 'Customer', category: 'Support',
    title: 'Reduce API Latency by 50%', description: 'Optimize backend query performance',
    uom: 'MIN', target_value: 100, weightage: 100, priority: 'Critical', start_date: '2023-01-01', end_date: '2023-12-31',
    progress_percentage: 100, cycle_year: 'FY25', approval_status: 'Locked', manager_feedback: 'Exceptional work on the indexing strategy!', created_at: new Date(Date.now() - 31536000000).toISOString()
  },
  {
    id: 'g-5', user_id: 'emp-1', thrust_area: 'People', category: 'Mentorship',
    title: 'Onboard 3 New Junior Developers', description: 'Create documentation and pair program',
    uom: 'MIN', target_value: 3, weightage: 100, priority: 'Medium', start_date: '2022-01-01', end_date: '2022-12-31',
    progress_percentage: 66, cycle_year: 'FY24', approval_status: 'Locked', manager_feedback: 'Good effort, but one dev left early.', created_at: new Date(Date.now() - 63072000000).toISOString()
  }
];

const mockUpdates: QuarterlyUpdate[] = [
  {
    id: 'u-1', goal_id: 'g-1', quarter: 'Q1', planned_target: 25, actual_achievement: 25,
    status: 'Completed', update_message: 'Finished phase 1 architecture ahead of schedule.', attachment_url: 'mock',
    progress_added: 25, created_at: new Date(Date.now() - 86400000 * 5).toISOString()
  },
  {
    id: 'u-2', goal_id: 'g-1', quarter: 'Q2', planned_target: 50, actual_achievement: 45,
    status: 'On Track', update_message: 'Working on phase 2. Minor delays due to Auth changes.', attachment_url: null,
    progress_added: 45, created_at: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      users: mockUsers,
      goals: mockGoals,
      updates: mockUpdates,
      currentUser: null,
      
      setCurrentUser: (user) => set({ currentUser: user }),
      
      login: (email) => {
        const user = get().users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (user) {
          set({ currentUser: user });
        } else {
          throw new Error("Invalid credentials");
        }
      },
      
      logout: () => set({ currentUser: null }),
      
      addGoal: (goal) => set((state) => ({ goals: [...state.goals, goal] })),
      
      updateGoal: (id, patch) => set((state) => ({
        goals: state.goals.map(g => g.id === id ? { ...g, ...patch } : g)
      })),
      
      removeGoal: (id) => set((state) => ({
        goals: state.goals.filter(g => g.id !== id)
      })),
      
      addUpdate: (update) => set((state) => {
        const existing = state.updates.findIndex(u => u.goal_id === update.goal_id && u.quarter === update.quarter);
        if (existing >= 0) {
          const newUpdates = [...state.updates];
          newUpdates[existing] = { ...newUpdates[existing], ...update };
          return { updates: newUpdates };
        }
        return { updates: [...state.updates, { ...update, id: Math.random().toString() }] };
      }),
      
      updateUser: (id, patch) => set((state) => ({
        users: state.users.map(u => u.id === id ? { ...u, ...patch } : u)
      }))
    }),
    {
      name: 'goalset-storage-v2', // Changed key to force fresh mock data hydration
    }
  )
);

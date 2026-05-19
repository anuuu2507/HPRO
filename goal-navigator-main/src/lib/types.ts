export type UoM = "MIN" | "MAX" | "TIMELINE" | "ZERO";
export type GoalStatus = "Draft" | "Submitted" | "Rework" | "Approved" | "Locked";
export type Quarter = "Q1" | "Q2" | "Q3" | "Q4";
export type CheckinStatus = "Not Started" | "On Track" | "Completed";
export type Priority = "Low" | "Medium" | "High" | "Critical";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "Employee" | "Manager" | "HR/Admin";
  department: string | null;
  designation: string | null;
  manager_id: string | null;
  phone: string | null;
  profile_image: string | null;
  created_at: string;
}

export interface QuarterlyUpdate {
  id?: string;
  goal_id: string;
  quarter: Quarter;
  planned_target: number;
  actual_achievement: number | null;
  status: CheckinStatus;
  update_message: string | null;
  progress_added: number;
  attachment_url: string | null;
  created_at?: string;
}

export interface Goal {
  id: string;
  user_id: string;
  thrust_area: string;
  category: string | null;
  title: string;
  description: string;
  uom: UoM;
  target_value: number;
  weightage: number;
  priority: Priority;
  start_date: string | null;
  end_date: string | null;
  progress_percentage: number;
  cycle_year: string;
  approval_status: GoalStatus;
  manager_feedback: string | null;
  updates?: QuarterlyUpdate[];
  users?: Partial<UserProfile>; // When joined
  submitted_at?: string;
  approved_at?: string;
  created_at?: string;
}

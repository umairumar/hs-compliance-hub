export type UserRole = "uk_admin" | "region_manager" | "site_manager" | "trustee";
export type CheckFrequency = "daily" | "weekly" | "monthly";
export type CheckStatus = "pending" | "completed" | "overdue" | "skipped";
export type ConcernStatus = "open" | "in_review" | "resolved" | "closed";
export type ConcernPriority = "low" | "medium" | "high" | "critical";
export type TaskStatus = "open" | "in_progress" | "completed" | "cancelled";
export type UrgentNoticeStatus =
  | "open"
  | "in_progress"
  | "awaiting_feedback"
  | "closed";

export interface Region {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface Centre {
  id: string;
  region_id: string;
  name: string;
  code: string;
  address_line1: string | null;
  city: string | null;
  postcode: string | null;
  is_active: boolean;
  created_at: string;
  regions?: Region;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  region_id: string | null;
  centre_id: string | null;
  is_active: boolean;
}

export interface CheckTemplate {
  id: string;
  title: string;
  description: string | null;
  frequency: CheckFrequency;
  uk_standard_ref: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface CheckInstance {
  id: string;
  template_id: string;
  centre_id: string;
  due_date: string;
  status: CheckStatus;
  completed_at: string | null;
  notes: string | null;
  check_templates?: CheckTemplate;
  centres?: Centre;
}

export interface Concern {
  id: string;
  centre_id: string;
  raised_by: string;
  title: string;
  description: string;
  priority: ConcernPriority;
  status: ConcernStatus;
  created_at: string;
  centres?: Centre;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  centre_id: string | null;
  region_id: string | null;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
}

export interface UrgentNotice {
  id: string;
  centre_id: string;
  title: string;
  description: string;
  due_date: string | null;
  status: UrgentNoticeStatus;
  feedback_required: boolean;
  feedback_text: string | null;
  feedback_submitted_at: string | null;
  created_at: string;
  centres?: Centre;
}

export interface Document {
  id: string;
  title: string;
  category: string;
  storage_path: string;
  file_name: string;
  centre_id: string | null;
  region_id: string | null;
  created_at: string;
}

export interface ComplianceSummary {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completionRate: number;
}

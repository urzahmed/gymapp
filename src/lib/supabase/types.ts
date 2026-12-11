export type Goal = "muscle_gain" | "fat_loss" | "maintenance";
export type Role = "member" | "admin" | "manager";
export const isAdminRole = (role?: Role | null): boolean => role === "admin" || role === "manager";
export type Method = "qr_scan" | "manual_tap" | "manager_override";
export interface Profile { id: string; full_name: string; phone: string; role: Role; member_code: string | null; goal: Goal; weight_kg: number | null; height_cm: number | null; created_at: string }
export interface Membership { id: string; user_id: string; plan_name: string; start_date: string; end_date: string; total_fee: number; amount_paid: number; due_amount: number; status: "active" | "expiring_soon" | "expired"; updated_at: string }
export interface Attendance { id: string; user_id: string; check_in_date: string; checked_in_at: string; method: Method }
export interface Meal { id: string; time: string; title: string; items: string; calories: number; protein: number; carbs: number; fats: number }
export interface DietPlan { id: string; goal: Goal; daily_calories: number; protein_g: number; carbs_g: number; fats_g: number; meals: Meal[] }
export interface DietLog { id: string; user_id: string; log_date: string; completed_meal_ids: string[] }
export interface MemberRow { profile: Profile; membership: Membership | null; checkedToday: boolean }
export interface NewMember { full_name: string; phone: string; email?: string; password?: string; plan_name: string; start_date: string; end_date: string; total_fee: number; amount_paid: number }
export interface Me { profile: Profile; membership: Membership | null }

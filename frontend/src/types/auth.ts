export type UserRole = 'student' | 'donor' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  university: string | null;
  department: string | null;
  student_year: string | null;
  phone: string | null;
  wallet_address: string | null;
  can_verify_campaigns: boolean;
  can_authorize_withdrawals: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// User & Auth Types
export type UserRole = 'admin' | 'employee';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
  position: string;
  avatar?: string;
  createdAt: string;
  isDeleted?: boolean;
}

// Attendance Types
export type AttendanceStatus = 'on_time' | 'late' | 'absent' | 'early_leave';

export interface Attendance {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  clockIn?: string; // HH:mm:ss
  clockOut?: string; // HH:mm:ss
  status: AttendanceStatus;
  notes?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  lateMinutes?: number;
  earlyLeave?: boolean;
}

// Leave Types
export type LeaveType = 'sick' | 'permit' | 'annual' | 'personal' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface Leave {
  id: string;
  userId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  attachment?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

// Dashboard Stats
export interface DashboardStats {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  onLeaveToday: number;
  absentToday: number;
}

// Time Policy Config
export const TIME_POLICY = {
  clockInStart: '07:00',
  clockInEnd: '08:00',
  clockOutMin: '17:00',
  timezone: 'Asia/Jakarta',
} as const;

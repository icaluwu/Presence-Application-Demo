import { AttendanceStatus, TIME_POLICY, Attendance } from '@/types';
import { createAttendance, getTodayAttendance, updateAttendance } from './storage';

// Get current time in WIB timezone
export function getCurrentTime(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: TIME_POLICY.timezone }));
}

// Format time as HH:mm:ss
export function formatTime(date: Date): string {
  return date.toTimeString().slice(0, 8);
}

// Format time as HH:mm
export function formatTimeShort(date: Date): string {
  return date.toTimeString().slice(0, 5);
}

// Format date as YYYY-MM-DD
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// Parse time string to minutes from midnight
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Check if clock in is allowed (after 07:00)
export function canClockIn(): boolean {
  const now = getCurrentTime();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = timeToMinutes(TIME_POLICY.clockInStart);
  return currentMinutes >= startMinutes;
}

// Calculate attendance status based on clock in time
export function calculateStatus(clockInTime: string): { status: AttendanceStatus; lateMinutes: number } {
  const clockInMinutes = timeToMinutes(clockInTime);
  const endMinutes = timeToMinutes(TIME_POLICY.clockInEnd);
  
  if (clockInMinutes <= endMinutes) {
    return { status: 'on_time', lateMinutes: 0 };
  } else {
    const lateMinutes = clockInMinutes - endMinutes;
    return { status: 'late', lateMinutes };
  }
}

// Check if early leave (before 17:00)
export function isEarlyLeave(clockOutTime: string): boolean {
  const clockOutMinutes = timeToMinutes(clockOutTime);
  const minMinutes = timeToMinutes(TIME_POLICY.clockOutMin);
  return clockOutMinutes < minMinutes;
}

// Clock in action
export function clockIn(
  userId: string, 
  location: { latitude: number; longitude: number }
): Attendance | { error: string } {
  const today = formatDate(getCurrentTime());
  const existingAttendance = getTodayAttendance(userId);
  
  if (existingAttendance && existingAttendance.clockIn) {
    return { error: 'Anda sudah melakukan clock in hari ini' };
  }
  
  if (!canClockIn()) {
    return { error: 'Clock in belum tersedia. Silakan tunggu hingga jam 07:00' };
  }
  
  const clockInTime = formatTime(getCurrentTime());
  const { status, lateMinutes } = calculateStatus(clockInTime);
  
  if (existingAttendance) {
    // Update existing absent record
    return updateAttendance(existingAttendance.id, {
      clockIn: clockInTime,
      status,
      lateMinutes,
      location,
    }) as Attendance;
  }
  
  return createAttendance({
    userId,
    date: today,
    clockIn: clockInTime,
    status,
    lateMinutes,
    location,
  });
}

// Clock out action
export function clockOut(userId: string): Attendance | { error: string } {
  const attendance = getTodayAttendance(userId);
  
  if (!attendance) {
    return { error: 'Anda belum melakukan clock in hari ini' };
  }
  
  if (attendance.clockOut) {
    return { error: 'Anda sudah melakukan clock out hari ini' };
  }
  
  const clockOutTime = formatTime(getCurrentTime());
  const isEarly = isEarlyLeave(clockOutTime);
  
  return updateAttendance(attendance.id, {
    clockOut: clockOutTime,
    status: isEarly ? 'early_leave' : attendance.status,
    notes: isEarly ? 'Pulang lebih awal' : attendance.notes,
  }) as Attendance;
}

// Get status display info
export function getStatusInfo(status: AttendanceStatus): { label: string; color: string } {
  switch (status) {
    case 'on_time':
      return { label: 'Tepat Waktu', color: 'text-green-600 bg-green-100' };
    case 'late':
      return { label: 'Terlambat', color: 'text-red-600 bg-red-100' };
    case 'absent':
      return { label: 'Alpha', color: 'text-gray-600 bg-gray-100' };
    case 'early_leave':
      return { label: 'Pulang Cepat', color: 'text-yellow-600 bg-yellow-100' };
    default:
      return { label: '-', color: 'text-muted-foreground' };
  }
}

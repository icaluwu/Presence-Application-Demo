import { Attendance, User, Leave } from '@/types';
import { getStatusInfo } from './attendance';

function formatCSVValue(value: string | number | undefined): string {
  if (value === undefined || value === null) return '';
  const stringValue = String(value);
  // Escape quotes and wrap in quotes if contains comma, newline, or quote
  if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function downloadCSV(content: string, filename: string): void {
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportEmployeesToCSV(users: User[]): void {
  const headers = ['ID', 'Nama', 'Email', 'Departemen', 'Posisi', 'Role', 'Tanggal Dibuat'];
  const rows = users.map(user => [
    formatCSVValue(user.id),
    formatCSVValue(user.name),
    formatCSVValue(user.email),
    formatCSVValue(user.department),
    formatCSVValue(user.position),
    formatCSVValue(user.role),
    formatCSVValue(user.createdAt ? new Date(user.createdAt).toLocaleDateString('id-ID') : ''),
  ].join(','));
  
  const csv = [headers.join(','), ...rows].join('\n');
  const date = new Date().toISOString().split('T')[0];
  downloadCSV(csv, `karyawan_${date}.csv`);
}

export function exportAttendancesToCSV(
  attendances: Attendance[], 
  users: User[], 
  month?: string
): void {
  const headers = ['Tanggal', 'ID Karyawan', 'Nama Karyawan', 'Departemen', 'Clock In', 'Clock Out', 'Status', 'Menit Terlambat', 'Pulang Awal', 'Catatan', 'Latitude', 'Longitude'];
  
  const rows = attendances.map(att => {
    const user = users.find(u => u.id === att.userId);
    const statusInfo = getStatusInfo(att.status);
    return [
      formatCSVValue(att.date),
      formatCSVValue(att.userId),
      formatCSVValue(user?.name || 'Unknown'),
      formatCSVValue(user?.department || ''),
      formatCSVValue(att.clockIn || ''),
      formatCSVValue(att.clockOut || ''),
      formatCSVValue(statusInfo.label),
      formatCSVValue(att.lateMinutes || 0),
      formatCSVValue(att.earlyLeave ? 'Ya' : 'Tidak'),
      formatCSVValue(att.notes || ''),
      formatCSVValue(att.location?.latitude || ''),
      formatCSVValue(att.location?.longitude || ''),
    ].join(',');
  });
  
  const csv = [headers.join(','), ...rows].join('\n');
  const filename = month ? `kehadiran_${month}.csv` : `kehadiran_${new Date().toISOString().split('T')[0]}.csv`;
  downloadCSV(csv, filename);
}

export function exportLeavesToCSV(leaves: Leave[], users: User[]): void {
  const headers = ['ID', 'Nama Karyawan', 'Tipe', 'Tanggal Mulai', 'Tanggal Selesai', 'Alasan', 'Status', 'Dibuat', 'Ditinjau'];
  
  const leaveTypeLabels: Record<string, string> = {
    sick: 'Sakit',
    permit: 'Izin',
    annual: 'Cuti Tahunan',
    personal: 'Pribadi',
    other: 'Lainnya',
  };
  
  const statusLabels: Record<string, string> = {
    pending: 'Menunggu',
    approved: 'Disetujui',
    rejected: 'Ditolak',
  };
  
  const rows = leaves.map(leave => {
    const user = users.find(u => u.id === leave.userId);
    return [
      formatCSVValue(leave.id),
      formatCSVValue(user?.name || 'Unknown'),
      formatCSVValue(leaveTypeLabels[leave.type] || leave.type),
      formatCSVValue(leave.startDate),
      formatCSVValue(leave.endDate),
      formatCSVValue(leave.reason),
      formatCSVValue(statusLabels[leave.status] || leave.status),
      formatCSVValue(leave.createdAt ? new Date(leave.createdAt).toLocaleDateString('id-ID') : ''),
      formatCSVValue(leave.reviewedAt ? new Date(leave.reviewedAt).toLocaleDateString('id-ID') : ''),
    ].join(',');
  });
  
  const csv = [headers.join(','), ...rows].join('\n');
  const date = new Date().toISOString().split('T')[0];
  downloadCSV(csv, `izin_cuti_${date}.csv`);
}

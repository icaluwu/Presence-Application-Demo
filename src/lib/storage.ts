import { User, Attendance, Leave } from '@/types';

const STORAGE_KEYS = {
  USERS: 'epresence_users',
  ATTENDANCES: 'epresence_attendances',
  LEAVES: 'epresence_leaves',
  CURRENT_USER: 'epresence_current_user',
  SESSION_EXPIRY: 'epresence_session_expiry',
} as const;

// Session timeout in milliseconds (30 minutes)
const SESSION_TIMEOUT = 30 * 60 * 1000;

// Initialize with default admin user
export const DEFAULT_ADMIN: User = {
  id: 'admin-001',
  name: 'Super Admin',
  email: 'admin@epresence.com',
  password: 'admin123', // In real app, this would be hashed
  role: 'admin',
  department: 'Management',
  position: 'System Administrator',
  createdAt: new Date().toISOString(),
};

// Initialize storage with default data
export function initializeStorage(): void {
  const existingUsers = localStorage.getItem(STORAGE_KEYS.USERS);
  if (!existingUsers) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([DEFAULT_ADMIN]));
  }
  
  if (!localStorage.getItem(STORAGE_KEYS.ATTENDANCES)) {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCES, JSON.stringify([]));
  }
  
  if (!localStorage.getItem(STORAGE_KEYS.LEAVES)) {
    localStorage.setItem(STORAGE_KEYS.LEAVES, JSON.stringify([]));
  }
}

// Generic storage helpers
function getItems<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// User operations
export function getUsers(): User[] {
  return getItems<User>(STORAGE_KEYS.USERS).filter(u => !u.isDeleted);
}

export function getAllUsers(): User[] {
  return getItems<User>(STORAGE_KEYS.USERS);
}

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(user: Omit<User, 'id' | 'createdAt'>): User {
  const users = getAllUsers();
  const newUser: User = {
    ...user,
    id: `user-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  setItems(STORAGE_KEYS.USERS, users);
  return newUser;
}

export function updateUser(id: string, updates: Partial<User>): User | null {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === id);
  if (index === -1) return null;
  
  users[index] = { ...users[index], ...updates };
  setItems(STORAGE_KEYS.USERS, users);
  return users[index];
}

export function deleteUser(id: string): boolean {
  // Prevent deleting the super admin
  if (id === 'admin-001') return false;
  
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === id);
  if (index === -1) return false;
  
  users[index].isDeleted = true;
  setItems(STORAGE_KEYS.USERS, users);
  return true;
}

// Session management
export function setCurrentUser(user: User | null): void {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    refreshSession();
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.SESSION_EXPIRY);
  }
}

export function getCurrentUser(): User | null {
  const sessionExpiry = localStorage.getItem(STORAGE_KEYS.SESSION_EXPIRY);
  if (sessionExpiry && Date.now() > parseInt(sessionExpiry)) {
    // Session expired
    setCurrentUser(null);
    return null;
  }
  
  const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (data) {
    refreshSession();
    return JSON.parse(data);
  }
  return null;
}

export function refreshSession(): void {
  localStorage.setItem(STORAGE_KEYS.SESSION_EXPIRY, String(Date.now() + SESSION_TIMEOUT));
}

// Attendance operations
export function getAttendances(): Attendance[] {
  return getItems<Attendance>(STORAGE_KEYS.ATTENDANCES);
}

export function getAttendancesByUser(userId: string): Attendance[] {
  return getAttendances().filter(a => a.userId === userId);
}

export function getAttendanceByDate(userId: string, date: string): Attendance | undefined {
  return getAttendances().find(a => a.userId === userId && a.date === date);
}

export function getTodayAttendance(userId: string): Attendance | undefined {
  const today = new Date().toISOString().split('T')[0];
  return getAttendanceByDate(userId, today);
}

export function createAttendance(attendance: Omit<Attendance, 'id'>): Attendance {
  const attendances = getAttendances();
  const newAttendance: Attendance = {
    ...attendance,
    id: `att-${Date.now()}`,
  };
  attendances.push(newAttendance);
  setItems(STORAGE_KEYS.ATTENDANCES, attendances);
  return newAttendance;
}

export function updateAttendance(id: string, updates: Partial<Attendance>): Attendance | null {
  const attendances = getAttendances();
  const index = attendances.findIndex(a => a.id === id);
  if (index === -1) return null;
  
  attendances[index] = { ...attendances[index], ...updates };
  setItems(STORAGE_KEYS.ATTENDANCES, attendances);
  return attendances[index];
}

// Leave operations
export function getLeaves(): Leave[] {
  return getItems<Leave>(STORAGE_KEYS.LEAVES);
}

export function getLeavesByUser(userId: string): Leave[] {
  return getLeaves().filter(l => l.userId === userId);
}

export function getPendingLeaves(): Leave[] {
  return getLeaves().filter(l => l.status === 'pending');
}

export function createLeave(leave: Omit<Leave, 'id' | 'createdAt' | 'status'>): Leave {
  const leaves = getLeaves();
  const newLeave: Leave = {
    ...leave,
    id: `leave-${Date.now()}`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  leaves.push(newLeave);
  setItems(STORAGE_KEYS.LEAVES, leaves);
  return newLeave;
}

export function updateLeave(id: string, updates: Partial<Leave>): Leave | null {
  const leaves = getLeaves();
  const index = leaves.findIndex(l => l.id === id);
  if (index === -1) return null;
  
  leaves[index] = { ...leaves[index], ...updates };
  setItems(STORAGE_KEYS.LEAVES, leaves);
  return leaves[index];
}

// Check if user is on approved leave for a date
export function isUserOnLeave(userId: string, date: string): boolean {
  return getLeaves().some(l => 
    l.userId === userId && 
    l.status === 'approved' &&
    date >= l.startDate && 
    date <= l.endDate
  );
}

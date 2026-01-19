import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User } from '@/types';
import { 
  getCurrentUser, 
  setCurrentUser as setStoredUser, 
  getUserByEmail,
  initializeStorage,
  refreshSession,
  updateUser 
} from '@/lib/storage';
import { useNavigate } from 'react-router-dom';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize storage on first load
    initializeStorage();
    
    // Check for existing session
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
    
    // Set up activity listener for session refresh
    const handleActivity = () => {
      if (getCurrentUser()) {
        refreshSession();
      }
    };
    
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keypress', handleActivity);
    
    // Check session every minute
    const interval = setInterval(() => {
      const currentUser = getCurrentUser();
      if (!currentUser && user) {
        setUser(null);
      }
    }, 60000);
    
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      clearInterval(interval);
    };
  }, [user]);

  const login = useCallback(async (email: string, password: string) => {
    const foundUser = getUserByEmail(email);
    
    if (!foundUser) {
      return { success: false, error: 'Email tidak ditemukan' };
    }
    
    if (foundUser.password !== password) {
      return { success: false, error: 'Password salah' };
    }
    
    setStoredUser(foundUser);
    setUser(foundUser);
    return { success: true };
  }, []);

  const logout = useCallback(() => {
    setStoredUser(null);
    setUser(null);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    if (!user) {
      return { success: false, error: 'User tidak ditemukan' };
    }
    
    if (user.password !== currentPassword) {
      return { success: false, error: 'Password lama salah' };
    }
    
    if (newPassword.length < 8) {
      return { success: false, error: 'Password baru minimal 8 karakter' };
    }
    
    const updatedUser = updateUser(user.id, { password: newPassword });
    if (updatedUser) {
      setStoredUser(updatedUser);
      setUser(updatedUser);
      return { success: true };
    }
    
    return { success: false, error: 'Gagal mengubah password' };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function useRequireAuth(redirectTo: string = '/login') {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isLoading && !user) {
      navigate(redirectTo);
    }
  }, [user, isLoading, navigate, redirectTo]);
  
  return { user, isLoading };
}

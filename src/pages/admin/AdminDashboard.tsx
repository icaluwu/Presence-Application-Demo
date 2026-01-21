import { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { getUsers, getAttendances, getPendingLeaves, getLeaves } from '@/lib/storage';
import { getStatusInfo, formatDate, getCurrentTime } from '@/lib/attendance';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  UserCheck, 
  Clock, 
  FileText, 
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import AttendanceMap from '@/components/admin/AttendanceMap';

export default function AdminDashboard() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    lateToday: 0,
    onLeave: 0,
    pendingLeaves: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [todayAttendances, setTodayAttendances] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
    if (user?.role === 'employee') {
      navigate('/employee');
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    const users = getUsers().filter(u => u.role === 'employee');
    const today = formatDate(getCurrentTime());
    const attendances = getAttendances().filter(a => a.date === today);
    const pendingLeaves = getPendingLeaves();
    const approvedLeaves = getLeaves().filter(l => 
      l.status === 'approved' && 
      today >= l.startDate && 
      today <= l.endDate
    );

    setStats({
      totalEmployees: users.length,
      presentToday: attendances.filter(a => a.clockIn).length,
      lateToday: attendances.filter(a => a.status === 'late').length,
      onLeave: approvedLeaves.length,
      pendingLeaves: pendingLeaves.length,
    });

    // Store for map
    setTodayAttendances(attendances);
    setEmployees(users);

    // Recent activity
    const recent = attendances
      .map(a => {
        const emp = getUsers().find(u => u.id === a.userId);
        return { ...a, employeeName: emp?.name || 'Unknown' };
      })
      .sort((a, b) => (b.clockIn || '').localeCompare(a.clockIn || ''))
      .slice(0, 5);
    setRecentActivity(recent);
  }, []);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
    { icon: Users, label: 'Karyawan', href: '/admin/employees' },
    { icon: FileText, label: 'Approval Izin', href: '/admin/leaves', badge: stats.pendingLeaves },
    { icon: Clock, label: 'Laporan', href: '/admin/reports' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden bg-card border-b sticky top-0 z-20">
        <div className="px-4 py-3 flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </Button>
          <h1 className="font-semibold">E-Presence Admin</h1>
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-background/80 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 h-full w-64 bg-card border-r z-40 transform transition-transform lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-4 border-b flex items-center justify-between">
          <h1 className="font-bold text-lg">E-Presence</h1>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <Link key={item.href} to={item.href} onClick={() => setSidebarOpen(false)}>
              <Button variant="ghost" className="w-full justify-start">
                <item.icon className="w-4 h-4 mr-3" />
                {item.label}
                {item.badge ? (
                  <span className="ml-auto bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </Button>
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t">
          <div className="text-sm text-muted-foreground mb-2">{user.name}</div>
          <Button variant="outline" size="sm" className="w-full" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Keluar
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 p-6">
        <h2 className="text-2xl font-bold mb-6">Dashboard</h2>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Karyawan</p>
                  <p className="text-3xl font-bold">{stats.totalEmployees}</p>
                </div>
                <Users className="w-8 h-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Hadir Hari Ini</p>
                  <p className="text-3xl font-bold text-green-600">{stats.presentToday}</p>
                </div>
                <UserCheck className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Terlambat</p>
                  <p className="text-3xl font-bold text-red-600">{stats.lateToday}</p>
                </div>
                <Clock className="w-8 h-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Izin/Cuti</p>
                  <p className="text-3xl font-bold text-yellow-600">{stats.onLeave}</p>
                </div>
                <FileText className="w-8 h-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Attendance Map */}
        <AttendanceMap attendances={todayAttendances} users={employees} />

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Terbaru Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Belum ada aktivitas hari ini</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((activity) => {
                  const statusInfo = getStatusInfo(activity.status);
                  return (
                    <div key={activity.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div>
                        <p className="font-medium">{activity.employeeName}</p>
                        <p className="text-sm text-muted-foreground">
                          Clock In: {activity.clockIn || '-'} | Clock Out: {activity.clockOut || '-'}
                        </p>
                      </div>
                      <span className={cn("text-xs px-2 py-1 rounded", statusInfo.color)}>
                        {statusInfo.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

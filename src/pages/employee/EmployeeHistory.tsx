import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { getAttendancesByUser } from '@/lib/storage';
import { getStatusInfo } from '@/lib/attendance';
import { Attendance } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

export default function EmployeeHistory() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
    if (user?.role === 'admin') {
      navigate('/admin');
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    if (user) {
      const allAttendances = getAttendancesByUser(user.id);
      // Filter by current month
      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
      
      const filtered = allAttendances.filter(a => {
        const date = new Date(a.date);
        return date >= monthStart && date <= monthEnd;
      }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setAttendances(filtered);
    }
  }, [user, currentMonth]);

  const prevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthLabel = currentMonth.toLocaleDateString('id-ID', { 
    month: 'long', 
    year: 'numeric' 
  });

  // Calculate stats
  const stats = {
    onTime: attendances.filter(a => a.status === 'on_time').length,
    late: attendances.filter(a => a.status === 'late').length,
    absent: attendances.filter(a => a.status === 'absent').length,
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center gap-4">
          <Link to="/employee">
            <Button variant="ghost" size="icon">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="font-semibold text-lg">Riwayat Absensi</h1>
            <p className="text-sm text-muted-foreground">{user.name}</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6 max-w-lg">
        {/* Month Selector */}
        <div className="flex items-center justify-between">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium">{monthLabel}</span>
          </div>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 pb-3 text-center">
              <p className="text-2xl font-bold text-green-600">{stats.onTime}</p>
              <p className="text-xs text-muted-foreground">Tepat Waktu</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3 text-center">
              <p className="text-2xl font-bold text-red-600">{stats.late}</p>
              <p className="text-xs text-muted-foreground">Terlambat</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3 text-center">
              <p className="text-2xl font-bold text-gray-600">{stats.absent}</p>
              <p className="text-xs text-muted-foreground">Alpha</p>
            </CardContent>
          </Card>
        </div>

        {/* Attendance List */}
        <div className="space-y-3">
          {attendances.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Tidak ada data absensi bulan ini
              </CardContent>
            </Card>
          ) : (
            attendances.map((attendance) => {
              const statusInfo = getStatusInfo(attendance.status);
              const date = new Date(attendance.date);
              
              return (
                <Card key={attendance.id}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium">
                          {date.toLocaleDateString('id-ID', { 
                            weekday: 'long', 
                            day: 'numeric', 
                            month: 'short' 
                          })}
                        </p>
                      </div>
                      <Badge className={statusInfo.color}>
                        {statusInfo.label}
                      </Badge>
                    </div>
                    <div className="flex gap-6 text-sm text-muted-foreground">
                      <div>
                        <span className="text-xs">Masuk: </span>
                        <span className="font-mono">{attendance.clockIn || '--:--'}</span>
                      </div>
                      <div>
                        <span className="text-xs">Pulang: </span>
                        <span className="font-mono">{attendance.clockOut || '--:--'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}

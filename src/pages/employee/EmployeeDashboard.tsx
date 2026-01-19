import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useServerTime } from '@/hooks/useServerTime';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useToast } from '@/hooks/use-toast';
import { getTodayAttendance } from '@/lib/storage';
import { clockIn, clockOut, getStatusInfo, canClockIn } from '@/lib/attendance';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  MapPin, 
  Calendar,
  FileText,
  User,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { Attendance } from '@/types';

export default function EmployeeDashboard() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const { formattedTime, formattedDate, seconds } = useServerTime();
  const { getLocation, isLoading: locationLoading, error: locationError } = useGeolocation();
  const { toast } = useToast();
  const [todayAttendance, setTodayAttendance] = useState<Attendance | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
    if (user?.role === 'admin') {
      navigate('/admin');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      const attendance = getTodayAttendance(user.id);
      setTodayAttendance(attendance);
    }
  }, [user]);

  const refreshAttendance = useCallback(() => {
    if (user) {
      const attendance = getTodayAttendance(user.id);
      setTodayAttendance(attendance);
    }
  }, [user]);

  const handleClockIn = async () => {
    if (!user) return;
    
    setIsProcessing(true);
    const location = await getLocation();
    
    if (!location) {
      toast({
        title: 'Gagal',
        description: locationError || 'Lokasi diperlukan untuk absen masuk',
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }
    
    const result = clockIn(user.id, location);
    
    if ('error' in result) {
      toast({
        title: 'Gagal',
        description: result.error,
        variant: 'destructive',
      });
    } else {
      const statusInfo = getStatusInfo(result.status);
      toast({
        title: 'Berhasil Clock In',
        description: `Status: ${statusInfo.label}${result.lateMinutes ? ` (${result.lateMinutes} menit)` : ''}`,
      });
      refreshAttendance();
    }
    setIsProcessing(false);
  };

  const handleClockOut = async () => {
    if (!user) return;
    
    setIsProcessing(true);
    const result = clockOut(user.id);
    
    if ('error' in result) {
      toast({
        title: 'Gagal',
        description: result.error,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Berhasil Clock Out',
        description: 'Terima kasih, sampai jumpa besok!',
      });
      refreshAttendance();
    }
    setIsProcessing(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) return null;

  const hasClockIn = todayAttendance?.clockIn;
  const hasClockOut = todayAttendance?.clockOut;
  const statusInfo = todayAttendance ? getStatusInfo(todayAttendance.status) : null;
  const clockInEnabled = canClockIn();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-lg">E-Presence</h1>
            <p className="text-sm text-muted-foreground">Selamat datang, {user.name}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Keluar
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6 max-w-lg">
        {/* Clock Card */}
        <Card className="shadow-lg">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-muted-foreground">{formattedDate}</p>
            <div className="text-6xl font-mono font-bold my-4 tabular-nums">
              {formattedTime}
              <span className="text-2xl text-muted-foreground">:{seconds.toString().padStart(2, '0')}</span>
            </div>
            
            {/* Status Today */}
            {statusInfo && (
              <Badge className={`${statusInfo.color} mb-4`}>
                {statusInfo.label}
                {todayAttendance?.lateMinutes ? ` (${todayAttendance.lateMinutes} menit)` : ''}
              </Badge>
            )}
            
            {/* Clock In/Out Buttons */}
            <div className="space-y-3">
              {!hasClockIn ? (
                <Button
                  size="lg"
                  className="w-full h-14 text-lg bg-green-600 hover:bg-green-700"
                  onClick={handleClockIn}
                  disabled={!clockInEnabled || isProcessing || locationLoading}
                >
                  {isProcessing || locationLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground mr-2" />
                  ) : (
                    <LogIn className="w-5 h-5 mr-2" />
                  )}
                  {!clockInEnabled ? 'Belum Jam 07:00' : 'Clock In'}
                </Button>
              ) : !hasClockOut ? (
                <Button
                  size="lg"
                  variant="destructive"
                  className="w-full h-14 text-lg"
                  onClick={handleClockOut}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-destructive-foreground mr-2" />
                  ) : (
                    <LogOut className="w-5 h-5 mr-2" />
                  )}
                  Clock Out
                </Button>
              ) : (
                <div className="flex items-center justify-center gap-2 text-green-600 py-4">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="font-medium">Absensi Hari Ini Selesai</span>
                </div>
              )}
              
              {locationError && (
                <div className="flex items-center gap-2 text-sm text-destructive justify-center">
                  <AlertCircle className="w-4 h-4" />
                  <span>{locationError}</span>
                </div>
              )}
            </div>
            
            {/* Today's Time Log */}
            {todayAttendance && (
              <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">Jam Masuk</p>
                  <p className="font-mono font-semibold">
                    {todayAttendance.clockIn || '--:--'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Jam Pulang</p>
                  <p className="font-mono font-semibold">
                    {todayAttendance.clockOut || '--:--'}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-3">
          <Link to="/employee/history">
            <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
              <CardContent className="pt-4 pb-3 flex flex-col items-center text-center">
                <Calendar className="w-6 h-6 mb-2 text-primary" />
                <span className="text-sm font-medium">Riwayat</span>
              </CardContent>
            </Card>
          </Link>
          <Link to="/employee/leave">
            <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
              <CardContent className="pt-4 pb-3 flex flex-col items-center text-center">
                <FileText className="w-6 h-6 mb-2 text-primary" />
                <span className="text-sm font-medium">Ajukan Izin</span>
              </CardContent>
            </Card>
          </Link>
          <Link to="/employee/profile">
            <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
              <CardContent className="pt-4 pb-3 flex flex-col items-center text-center">
                <User className="w-6 h-6 mb-2 text-primary" />
                <span className="text-sm font-medium">Profil</span>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Location Info */}
        {todayAttendance?.location && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Lokasi Absen
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground font-mono">
                {todayAttendance.location.latitude.toFixed(6)}, {todayAttendance.location.longitude.toFixed(6)}
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

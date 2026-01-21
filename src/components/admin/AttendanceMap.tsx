import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, User as UserIcon } from 'lucide-react';
import { Attendance, User } from '@/types';
import { getStatusInfo } from '@/lib/attendance';
import { cn } from '@/lib/utils';

interface AttendanceMapProps {
  attendances: Attendance[];
  users: User[];
}

interface AttendanceWithUser extends Attendance {
  user?: User;
}

export default function AttendanceMap({ attendances, users }: AttendanceMapProps) {
  const attendancesWithLocation = useMemo(() => {
    return attendances
      .filter(att => att.location?.latitude && att.location?.longitude)
      .map(att => ({
        ...att,
        user: users.find(u => u.id === att.userId),
      })) as AttendanceWithUser[];
  }, [attendances, users]);

  // Group by approximate location for clustering display
  const locationGroups = useMemo(() => {
    const groups: Map<string, AttendanceWithUser[]> = new Map();
    
    attendancesWithLocation.forEach(att => {
      // Round to 3 decimal places for grouping (~100m precision)
      const key = `${att.location!.latitude.toFixed(3)},${att.location!.longitude.toFixed(3)}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(att);
    });
    
    return Array.from(groups.entries()).map(([key, items]) => {
      const [lat, lng] = key.split(',').map(Number);
      return {
        lat,
        lng,
        items,
        count: items.length,
      };
    });
  }, [attendancesWithLocation]);

  if (attendancesWithLocation.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Lokasi Clock-In Hari Ini
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground bg-muted/30 rounded-lg">
            <div className="text-center">
              <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Belum ada data lokasi clock-in hari ini</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Lokasi Clock-In Hari Ini ({attendancesWithLocation.length} karyawan)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Map Placeholder with Location Points */}
        <div className="relative h-[300px] bg-muted/30 rounded-lg overflow-hidden border">
          {/* Grid background */}
          <div className="absolute inset-0 opacity-10" 
            style={{ 
              backgroundImage: 'linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)',
              backgroundSize: '40px 40px' 
            }} 
          />
          
          {/* Location points visualization */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-full max-w-md h-full max-h-64">
              {locationGroups.map((group, index) => {
                // Distribute points in a visual pattern
                const angle = (index / locationGroups.length) * 2 * Math.PI;
                const radius = 30 + (index % 3) * 20;
                const x = 50 + Math.cos(angle) * radius;
                const y = 50 + Math.sin(angle) * radius;
                
                return (
                  <div
                    key={index}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
                    style={{ left: `${x}%`, top: `${y}%` }}
                  >
                    <div className="relative">
                      {/* Pulse animation */}
                      <div className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
                      
                      {/* Main marker */}
                      <div className={cn(
                        "relative z-10 flex items-center justify-center w-10 h-10 rounded-full shadow-lg",
                        group.count > 1 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-emerald-500 text-white"
                      )}>
                        {group.count > 1 ? (
                          <span className="text-sm font-bold">{group.count}</span>
                        ) : (
                          <MapPin className="h-5 w-5" />
                        )}
                      </div>
                      
                      {/* Tooltip on hover */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none">
                        <div className="bg-popover text-popover-foreground px-3 py-2 rounded-lg shadow-lg text-sm whitespace-nowrap border">
                          {group.items.slice(0, 3).map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <UserIcon className="h-3 w-3" />
                              <span>{item.user?.name || 'Unknown'}</span>
                            </div>
                          ))}
                          {group.count > 3 && (
                            <div className="text-muted-foreground">
                              +{group.count - 3} lainnya
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {/* Center office marker */}
              <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-6 h-6 rounded-full bg-muted border-2 border-border flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-foreground" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Legend */}
          <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur-sm px-3 py-2 rounded-lg text-xs border">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>Lokasi tunggal</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span>Beberapa karyawan</span>
            </div>
          </div>
        </div>
        
        {/* Location List */}
        <div className="space-y-2 max-h-[200px] overflow-y-auto">
          {attendancesWithLocation.map((att) => {
            const statusInfo = getStatusInfo(att.status);
            return (
              <div key={att.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-primary/10">
                    <UserIcon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{att.user?.name || 'Unknown'}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{att.clockIn}</span>
                      <span>•</span>
                      <MapPin className="h-3 w-3" />
                      <span>
                        {att.location?.latitude.toFixed(4)}, {att.location?.longitude.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge className={cn("text-xs", statusInfo.color)}>
                  {statusInfo.label}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

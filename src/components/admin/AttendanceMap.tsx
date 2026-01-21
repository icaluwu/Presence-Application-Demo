import { useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, User as UserIcon } from 'lucide-react';
import { Attendance, User } from '@/types';
import { getStatusInfo } from '@/lib/attendance';
import { cn } from '@/lib/utils';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom icon for attendance markers
const createCustomIcon = (status: string) => {
  const color = status === 'on_time' ? '#22c55e' : status === 'late' ? '#f59e0b' : '#ef4444';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background-color: ${color};
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

interface AttendanceMapProps {
  attendances: Attendance[];
  users: User[];
}

interface AttendanceWithUser extends Attendance {
  user?: User;
}

// Component to fit map bounds to markers
function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions.map(p => L.latLng(p[0], p[1])));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [map, positions]);
  
  return null;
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

  const positions = useMemo(() => {
    return attendancesWithLocation.map(att => [
      att.location!.latitude,
      att.location!.longitude,
    ] as [number, number]);
  }, [attendancesWithLocation]);

  // Default center: Jakarta
  const defaultCenter: [number, number] = [-6.2088, 106.8456];
  const center = positions.length > 0 ? positions[0] : defaultCenter;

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
          <div className="h-[400px] flex items-center justify-center text-muted-foreground bg-muted/30 rounded-lg">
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
        {/* Legend */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-white shadow" />
            <span className="text-muted-foreground">Tepat Waktu</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-amber-500 border-2 border-white shadow" />
            <span className="text-muted-foreground">Terlambat</span>
          </div>
        </div>

        {/* Interactive Map */}
        <div className="h-[400px] rounded-lg overflow-hidden border shadow-sm">
          <MapContainer
            center={center}
            zoom={13}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds positions={positions} />
            {attendancesWithLocation.map((att) => (
              <Marker
                key={att.id}
                position={[att.location!.latitude, att.location!.longitude]}
                icon={createCustomIcon(att.status)}
              >
                <Popup>
                  <div className="text-sm min-w-[180px]">
                    <p className="font-semibold text-base">{att.user?.name || 'Unknown'}</p>
                    <p className="text-gray-500">{att.user?.department || '-'}</p>
                    <div className="mt-2 space-y-1 text-gray-700">
                      <p className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>Clock In: <strong>{att.clockIn}</strong></span>
                      </p>
                      {att.clockOut && (
                        <p className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>Clock Out: <strong>{att.clockOut}</strong></span>
                        </p>
                      )}
                      <p className="flex items-center gap-1">
                        <span>Status: </span>
                        <strong className={att.status === 'on_time' ? 'text-green-600' : 'text-amber-600'}>
                          {att.status === 'on_time' ? 'Tepat Waktu' : 'Terlambat'}
                        </strong>
                      </p>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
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

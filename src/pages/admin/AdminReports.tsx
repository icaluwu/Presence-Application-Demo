import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Users, Clock, Calendar, TrendingUp, Download } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Attendance, User } from "@/types";
import { getAttendances, getUsers, getLeaves } from "@/lib/storage";
import { exportAttendancesToCSV, exportLeavesToCSV } from "@/lib/export";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend, subMonths } from "date-fns";
import { id } from "date-fns/locale";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

export default function AdminReports() {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const attendances = getAttendances();
  const users = getUsers().filter((u) => u.role === "employee");

  const months = useMemo(() => {
    const result = [];
    for (let i = 0; i < 6; i++) {
      const date = subMonths(new Date(), i);
      result.push({
        value: format(date, "yyyy-MM"),
        label: format(date, "MMMM yyyy", { locale: id }),
      });
    }
    return result;
  }, []);

  const monthlyData = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(startDate);

    const monthAttendances = attendances.filter((a) => {
      const attendanceDate = new Date(a.date);
      return attendanceDate >= startDate && attendanceDate <= endDate;
    });

    // Status breakdown
    const statusCounts = {
      onTime: monthAttendances.filter((a) => a.status === "on_time").length,
      late: monthAttendances.filter((a) => a.status === "late").length,
      earlyLeave: monthAttendances.filter((a) => a.earlyLeave === true).length,
    };

    // Daily attendance trend
    const workDays = eachDayOfInterval({ start: startDate, end: endDate }).filter(
      (day) => !isWeekend(day)
    );

    const dailyTrend = workDays.map((day) => {
      const dayStr = format(day, "yyyy-MM-dd");
      const dayAttendances = monthAttendances.filter((a) => a.date === dayStr);
      return {
        date: format(day, "d"),
        hadir: dayAttendances.length,
        tidakHadir: users.length - dayAttendances.length,
      };
    });

    // Department breakdown
    const departmentData: { [key: string]: { total: number; onTime: number; late: number } } = {};
    users.forEach((user) => {
      if (!departmentData[user.department]) {
        departmentData[user.department] = { total: 0, onTime: 0, late: 0 };
      }
    });

    monthAttendances.forEach((att) => {
      const user = users.find((u) => u.id === att.userId);
      if (user && departmentData[user.department]) {
        departmentData[user.department].total++;
        if (att.status === "on_time") {
          departmentData[user.department].onTime++;
        } else {
          departmentData[user.department].late++;
        }
      }
    });

    const departmentChart = Object.entries(departmentData).map(([name, data]) => ({
      name,
      tepatWaktu: data.onTime,
      terlambat: data.late,
    }));

    return {
      statusCounts,
      dailyTrend,
      departmentChart,
      totalDays: workDays.length,
      totalAttendances: monthAttendances.length,
    };
  }, [selectedMonth, attendances, users]);

  const pieData = [
    { name: "Tepat Waktu", value: monthlyData.statusCounts.onTime, color: "hsl(var(--chart-1))" },
    { name: "Terlambat", value: monthlyData.statusCounts.late, color: "hsl(var(--chart-2))" },
    { name: "Pulang Awal", value: monthlyData.statusCounts.earlyLeave, color: "hsl(var(--chart-3))" },
  ].filter((d) => d.value > 0);

  const attendanceRate = users.length > 0 && monthlyData.totalDays > 0
    ? Math.round((monthlyData.totalAttendances / (users.length * monthlyData.totalDays)) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Laporan & Statistik</h1>
              <p className="text-muted-foreground">Analisis kehadiran karyawan</p>
            </div>
          </div>
          <div className="flex gap-2 items-center">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              onClick={() => {
                const [year, month] = selectedMonth.split("-").map(Number);
                const startDate = startOfMonth(new Date(year, month - 1));
                const endDate = endOfMonth(startDate);
                const monthAttendances = attendances.filter((a) => {
                  const attendanceDate = new Date(a.date);
                  return attendanceDate >= startDate && attendanceDate <= endDate;
                });
                exportAttendancesToCSV(monthAttendances, users, selectedMonth);
                toast.success('Data kehadiran berhasil diexport');
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Kehadiran
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                const leaves = getLeaves();
                exportLeavesToCSV(leaves, users);
                toast.success('Data izin/cuti berhasil diexport');
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Izin
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Karyawan</p>
                  <p className="text-2xl font-bold">{users.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tingkat Kehadiran</p>
                  <p className="text-2xl font-bold">{attendanceRate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Terlambat</p>
                  <p className="text-2xl font-bold">{monthlyData.statusCounts.late}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Hari Kerja</p>
                  <p className="text-2xl font-bold">{monthlyData.totalDays}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Status Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Distribusi Status Kehadiran</CardTitle>
            </CardHeader>
            <CardContent>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  Tidak ada data kehadiran
                </div>
              )}
            </CardContent>
          </Card>

          {/* Department Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Kehadiran per Departemen</CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyData.departmentChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthlyData.departmentChart}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="tepatWaktu" name="Tepat Waktu" fill="hsl(var(--chart-1))" />
                    <Bar dataKey="terlambat" name="Terlambat" fill="hsl(var(--chart-2))" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  Tidak ada data departemen
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Daily Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Tren Kehadiran Harian</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyData.dailyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="hadir"
                    name="Hadir"
                    stroke="hsl(var(--chart-1))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--chart-1))" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="tidakHadir"
                    name="Tidak Hadir"
                    stroke="hsl(var(--chart-4))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--chart-4))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Tidak ada data kehadiran
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

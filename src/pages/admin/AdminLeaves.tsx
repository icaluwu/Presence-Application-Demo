import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, X, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Leave, User } from "@/types";
import { getLeaves, updateLeave, getUsers } from "@/lib/storage";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { toast } from "sonner";

export default function AdminLeaves() {
  const navigate = useNavigate();
  const [leaves, setLeaves] = useState<Leave[]>(getLeaves());
  const [users] = useState<User[]>(getUsers());
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const getUserName = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    return user?.name || "Unknown";
  };

  const getUserDepartment = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    return user?.department || "-";
  };

  const filteredLeaves = leaves
    .filter((leave) => statusFilter === "all" || leave.status === statusFilter)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleApprove = (leaveId: string) => {
    updateLeave(leaveId, { status: "approved" });
    setLeaves(getLeaves());
    toast.success("Pengajuan izin disetujui");
  };

  const handleReject = (leaveId: string) => {
    updateLeave(leaveId, { status: "rejected" });
    setLeaves(getLeaves());
    toast.success("Pengajuan izin ditolak");
  };

  const getStatusBadge = (status: Leave["status"]) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="text-amber-600 border-amber-600">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case "approved":
        return (
          <Badge className="bg-emerald-600">
            <Check className="h-3 w-3 mr-1" />
            Disetujui
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive">
            <X className="h-3 w-3 mr-1" />
            Ditolak
          </Badge>
        );
    }
  };

  const getTypeBadge = (type: Leave["type"]) => {
    switch (type) {
      case "sick":
        return <Badge variant="secondary">Sakit</Badge>;
      case "annual":
        return <Badge variant="secondary">Cuti Tahunan</Badge>;
      case "personal":
        return <Badge variant="secondary">Keperluan Pribadi</Badge>;
      case "other":
        return <Badge variant="secondary">Lainnya</Badge>;
    }
  };

  const pendingCount = leaves.filter((l) => l.status === "pending").length;

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Pengajuan Izin</h1>
            <p className="text-muted-foreground">
              {pendingCount > 0
                ? `${pendingCount} pengajuan menunggu persetujuan`
                : "Semua pengajuan telah diproses"}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>Daftar Pengajuan</CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Disetujui</SelectItem>
                <SelectItem value="rejected">Ditolak</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Karyawan</TableHead>
                    <TableHead className="hidden sm:table-cell">Departemen</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead className="hidden md:table-cell">Tanggal</TableHead>
                    <TableHead className="hidden lg:table-cell">Alasan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeaves.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        Tidak ada pengajuan izin
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLeaves.map((leave) => (
                      <TableRow key={leave.id}>
                        <TableCell className="font-medium">
                          {getUserName(leave.userId)}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {getUserDepartment(leave.userId)}
                        </TableCell>
                        <TableCell>{getTypeBadge(leave.type)}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="text-sm">
                            <div>
                              {format(new Date(leave.startDate), "d MMM yyyy", { locale: id })}
                            </div>
                            <div className="text-muted-foreground">
                              s/d {format(new Date(leave.endDate), "d MMM yyyy", { locale: id })}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell max-w-[200px] truncate">
                          {leave.reason}
                        </TableCell>
                        <TableCell>{getStatusBadge(leave.status)}</TableCell>
                        <TableCell className="text-right">
                          {leave.status === "pending" ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                onClick={() => handleApprove(leave.id)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => handleReject(leave.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

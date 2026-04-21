import { PortalLayout } from "@/components/portal/PortalLayout";
import { useApp } from "@/store/useApp";
import { PARENTS } from "@/data/mock";
import { Users, GraduationCap, FileText, ShieldCheck, Download, BarChart3, Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PERMISSION_LABELS } from "@/types/domain";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const card = "surface-card p-6";

const AdminHome = () => {
  const { user, requests, students, addStudent, updateStudent } = useApp();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<typeof students[number] | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    regNo: "",
    hostel: "",
    floor: "",
    room: "",
    shift: "1" as string,
    department: "",
    parentId: "",
    parentPhone: "",
  });

  const counts = {
    parents: PARENTS.length,
    students: students.length,
    requests: requests.length,
    pending: requests.filter((r) => r.status.startsWith("pending")).length,
    approved: requests.filter((r) => ["approved", "exited", "arrived"].includes(r.status)).length,
    rejected: requests.filter((r) => r.status === "rejected").length,
    notArrived: requests.filter((r) => r.status === "not_arrived").length,
  };

  const byHostel = students.reduce<Record<string, number>>((acc, s) => { acc[s.hostel] = (acc[s.hostel] || 0) + 1; return acc; }, {});
  const byType = requests.reduce<Record<string, number>>((acc, r) => { acc[r.type] = (acc[r.type] || 0) + 1; return acc; }, {});

  const exportCSV = () => {
    const header = ["id", "student", "regNo", "parent", "type", "status", "destination", "expectedLeave", "expectedReturn"].join(",");
    const lines = requests.map((r) => {
      const s = students.find((x) => x.id === r.studentId);
      const p = PARENTS.find((x) => x.id === r.parentId);
      return [r.id, s?.name, s?.regNo, p?.name, r.type, r.status, `"${r.destination}"`, r.expectedLeave, r.expectedReturn].join(",");
    });
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "wcc-requests.csv"; a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: "Requests CSV downloaded." });
  };

  const openAddDialog = () => {
    setEditingStudent(null);
    setFormData({ name: "", regNo: "", hostel: "", floor: "", room: "", shift: "1", department: "", parentId: "", parentPhone: "" });
    setIsDialogOpen(true);
  };

  const openEditDialog = (student: typeof students[number]) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      regNo: student.regNo,
      hostel: student.hostel,
      floor: student.floor,
      room: student.room,
      shift: String(student.shift),
      department: student.department,
      parentId: student.parentId,
      parentPhone: student.parentPhone || "",
    });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    const studentData = {
      name: formData.name,
      regNo: formData.regNo,
      hostel: formData.hostel,
      floor: formData.floor,
      room: formData.room,
      shift: parseInt(formData.shift) as 1 | 2,
      department: formData.department,
      parentId: formData.parentId,
      parentPhone: formData.parentPhone,
    };
    if (editingStudent) {
      updateStudent(editingStudent.id, studentData);
      toast({ title: "Student updated", description: `${formData.name}'s details have been updated.` });
    } else {
      addStudent(studentData);
      toast({ title: "Student added", description: `${formData.name} has been added.` });
    }
    setIsDialogOpen(false);
  };

  return (
    <PortalLayout>
      <section className="container py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-accent">Administrator</div>
            <h1 className="font-display text-4xl mt-2">Welcome, {user?.name}</h1>
            <p className="text-muted-foreground">Overview of the residents permission portal.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={openAddDialog} className="bg-gradient-hero text-primary-foreground"><Plus className="h-4 w-4 mr-1.5" />Add Student</Button>
            <Button onClick={exportCSV} className="bg-gradient-hero text-primary-foreground"><Download className="h-4 w-4 mr-1.5" />Export CSV</Button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          <Stat label="Parents" value={counts.parents} icon={<Users className="h-6 w-6" />} />
          <Stat label="Students" value={counts.students} icon={<GraduationCap className="h-6 w-6" />} />
          <Stat label="Total requests" value={counts.requests} icon={<FileText className="h-6 w-6" />} />
          <Stat label="Active staff" value={6} icon={<ShieldCheck className="h-6 w-6" />} />
        </div>

        <div className="grid lg:grid-cols-2 gap-5 mb-10">
          <div className={card}>
            <div className="flex items-center gap-2 mb-4"><BarChart3 className="h-5 w-5 text-accent" /><h3 className="font-display text-2xl">Requests by status</h3></div>
            <ul className="space-y-2 text-sm">
              <Row label="Pending" value={counts.pending} tone="text-warning" />
              <Row label="Approved · Active" value={counts.approved} tone="text-success" />
              <Row label="Rejected" value={counts.rejected} tone="text-destructive" />
              <Row label="Not arrived" value={counts.notArrived} tone="text-destructive" />
            </ul>
          </div>
          <div className={card}>
            <h3 className="font-display text-2xl mb-4">By permission type</h3>
            <ul className="space-y-2 text-sm">
              {Object.entries(byType).map(([k, v]) => <Row key={k} label={PERMISSION_LABELS[k as keyof typeof PERMISSION_LABELS] || k} value={v} />)}
            </ul>
          </div>
        </div>

        <div className={card}>
          <h3 className="font-display text-2xl mb-4">Students by hostel</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(byHostel).map(([h, n]) => (
              <div key={h} className="rounded-lg border border-border bg-secondary/40 p-4 flex items-center justify-between">
                <span className="text-sm">{h}</span>
                <span className="font-display text-2xl text-primary">{n}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Student List with Edit Option */}
        <div className={card}>
          <h3 className="font-display text-2xl mb-4">Student Details</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-2">Name</th>
                  <th className="text-left py-2 px-2">Reg No</th>
                  <th className="text-left py-2 px-2">Hostel</th>
                  <th className="text-left py-2 px-2">Floor</th>
                  <th className="text-left py-2 px-2">Room</th>
                  <th className="text-left py-2 px-2">Dept</th>
                  <th className="text-left py-2 px-2">Shift</th>
                  <th className="text-right py-2 px-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="py-2 px-2">{s.name}</td>
                    <td className="py-2 px-2">{s.regNo}</td>
                    <td className="py-2 px-2">{s.hostel}</td>
                    <td className="py-2 px-2">{s.floor}</td>
                    <td className="py-2 px-2">{s.room}</td>
                    <td className="py-2 px-2">{s.department}</td>
                    <td className="py-2 px-2">{s.shift}</td>
                    <td className="py-2 px-2 text-right">
                      <Button size="icon" variant="ghost" onClick={() => openEditDialog(s)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add/Edit Student Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingStudent ? "Edit Student" : "Add New Student"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Student name" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="regNo">Register Number</Label>
                <Input id="regNo" value={formData.regNo} onChange={(e) => setFormData({ ...formData, regNo: e.target.value })} placeholder="WCC24-001" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="hostel">Hostel</Label>
                  <Input id="hostel" value={formData.hostel} onChange={(e) => setFormData({ ...formData, hostel: e.target.value })} placeholder="Rose Hall" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="floor">Floor</Label>
                  <Input id="floor" value={formData.floor} onChange={(e) => setFormData({ ...formData, floor: e.target.value })} placeholder="2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="room">Room</Label>
                  <Input id="room" value={formData.room} onChange={(e) => setFormData({ ...formData, room: e.target.value })} placeholder="208" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} placeholder="Physics" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="shift">Shift</Label>
                  <Select value={formData.shift} onValueChange={(v) => setFormData({ ...formData, shift: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Shift 1</SelectItem>
                      <SelectItem value="2">Shift 2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="parentId">Parent ID</Label>
                  <Input id="parentId" value={formData.parentId} onChange={(e) => setFormData({ ...formData, parentId: e.target.value })} placeholder="parent-1" />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="parentPhone">Parent Phone</Label>
                <Input id="parentPhone" value={formData.parentPhone} onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })} placeholder="9876543210" />
              </div>
              <Button onClick={handleSave} className="mt-2">{editingStudent ? "Update Student" : "Add Student"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </PortalLayout>
  );
};

const Stat = ({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) => (
  <div className={card}>
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="font-display text-4xl mt-2">{value}</div>
      </div>
      <div className="p-3 rounded-xl bg-accent/10 text-accent">{icon}</div>
    </div>
  </div>
);
const Row = ({ label, value, tone }: { label: string; value: number; tone?: string }) => (
  <li className="flex items-center justify-between border-b border-border/50 last:border-0 pb-2">
    <span className="text-muted-foreground">{label}</span>
    <span className={`font-display text-xl ${tone || "text-foreground"}`}>{value}</span>
  </li>
);

export default AdminHome;

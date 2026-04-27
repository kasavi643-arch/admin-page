import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PortalLayout } from "@/components/portal/PortalLayout";
import { StatCard } from "@/components/portal/StatCard";
import { RequestTable } from "@/components/portal/RequestTable";
import { TableToolbar } from "@/components/portal/TableToolbar";
import { findParent, findStudent, useApp } from "@/store/useApp";
import { LogOut, LogIn, Stamp, ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PermissionRequest } from "@/types/domain";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RequestDetailDialog } from "@/components/portal/RequestDetailDialog";

export const SecurityHome = () => {
  const { user, requests } = useApp();
  const approved = requests.filter((r) => r.status === "pending_security").length;
  const exited = requests.filter((r) => r.status === "exited").length;
  const arrived = requests.filter((r) => r.status === "arrived").length;
  const notArrived = requests.filter((r) => r.status === "not_arrived").length;

  return (
    <PortalLayout>
      <section className="container py-10">
        <div className="bg-gradient-to-r from-rose-50 via-red-50 to-orange-50 rounded-3xl p-8 mb-10 border border-rose-100 shadow-sm">
          <div className="text-xs uppercase tracking-[0.22em] text-rose-600">Security Office</div>
          <h1 className="font-display text-4xl mt-2 mb-3 text-rose-900">Welcome, {user?.name}</h1>
          <p className="text-foreground/80 max-w-2xl">Security controls exit flow and arrival verification. Use this dashboard to confirm gate passes, record exits, and monitor late return events.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <StatCard to="/security/approved" title="Approved gate passes" count={approved} tone="warning" highlight icon={<Stamp className="h-6 w-6" />} description="Awaiting validation at the gate." />
          <StatCard to="/security/exited" title="Exited campus" count={exited} tone="success" icon={<LogIn className="h-6 w-6" />} description="Students who have left campus." />
          <StatCard to="/security/not-arrived" title="Not arrived" count={notArrived} tone="destructive" icon={<LogOut className="h-6 w-6" />} description="Students expected but not returned yet." />
          <StatCard to="/security/approved" title="Arrival pending" count={arrived} tone="secondary" icon={<ShieldCheck className="h-6 w-6" />} description="Track student arrival records." />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="surface-card rounded-3xl p-6 border border-rose-100">
            <div className="text-sm uppercase tracking-[0.22em] text-rose-600 mb-3">Security Quick Actions</div>
            <div className="space-y-3">
              <div className="rounded-2xl bg-rose-50 p-4 border border-rose-100">
                <div className="text-sm font-semibold text-rose-900">Gate pass issuance</div>
                <div className="text-xs text-rose-600 mt-1">View approved gate passes ready for exit.</div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4 border border-amber-100">
                <div className="text-sm font-semibold text-amber-900">Exit verification</div>
                <div className="text-xs text-amber-600 mt-1">Mark students as exited securely.</div>
              </div>
              <div className="rounded-2xl bg-red-50 p-4 border border-red-100">
                <div className="text-sm font-semibold text-red-900">Arrival tracking</div>
                <div className="text-xs text-red-600 mt-1">Record arrivals and manage not arrived cases.</div>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 border border-slate-100 col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Live security log</div>
                <h2 className="font-display text-2xl mt-2">Current gate-pass overview</h2>
              </div>
              <Button asChild variant="outline"><Link to="/security/approved">View details</Link></Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-slate-50 p-5 border border-slate-200">
                <div className="text-sm uppercase tracking-[0.22em] text-slate-500">Gate passes</div>
                <div className="text-3xl font-semibold mt-3 text-rose-900">{approved}</div>
                <p className="text-sm text-slate-600 mt-2">Approved and ready for exit.</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5 border border-slate-200">
                <div className="text-sm uppercase tracking-[0.22em] text-slate-500">Not arrived</div>
                <div className="text-3xl font-semibold mt-3 text-red-900">{notArrived}</div>
                <p className="text-sm text-slate-600 mt-2">Students overdue for return.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PortalLayout>
  );
};

const SecuritySection = ({ title, filter, action }: { title: string; filter: (r: PermissionRequest) => boolean; action?: "exit" | "arrive" }) => {
  const { requests, updateRequest, students } = useApp();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [hostel, setHostel] = useState("all");
  const [sel, setSel] = useState<PermissionRequest | null>(null);

  const HOSTELS = Array.from(new Set(students.map((s) => s.hostel)));

  const rows = useMemo(() => requests.filter(filter).filter((r) => {
    const s = findStudent(r.studentId);
    const p = findParent(r.parentId);
    if (hostel !== "all" && s?.hostel !== hostel) return false;
    return !search || `${s?.name} ${s?.regNo} ${p?.name}`.toLowerCase().includes(search.toLowerCase());
  }), [requests, filter, search, hostel]);

  const doExit = () => { if (!sel) return; updateRequest(sel.id, { status: "exited", actualLeave: new Date().toISOString() }); toast({ title: "Exit recorded" }); setSel(null); };
  const doArrive = () => { if (!sel) return; updateRequest(sel.id, { status: "arrived", actualReturn: new Date().toISOString() }); toast({ title: "Arrival recorded" }); setSel(null); };

  return (
    <PortalLayout>
      <section className="container py-10">
        <Button variant="ghost" asChild className="-ml-3 mb-4"><Link to="/security"><ArrowLeft className="h-4 w-4 mr-1" />Dashboard</Link></Button>
        <div className="text-xs uppercase tracking-[0.22em] text-accent">Security Office</div>
        <h1 className="font-display text-4xl mt-2 mb-6">{title}</h1>
        <TableToolbar search={search} onSearch={setSearch} filterHostel={hostel} onFilterHostel={setHostel} hostels={HOSTELS} />
        <RequestTable rows={rows} onRowClick={setSel} />
        <RequestDetailDialog
          request={sel}
          open={!!sel}
          onOpenChange={() => setSel(null)}
          actions={
            action === "exit" ? (
              <Button onClick={doExit} className="bg-gradient-hero text-primary-foreground"><LogOut className="h-4 w-4 mr-1.5" />Mark Exited</Button>
            ) : action === "arrive" ? (
              <Button onClick={doArrive} className="bg-gradient-hero text-primary-foreground"><LogIn className="h-4 w-4 mr-1.5" />Mark Arrived</Button>
            ) : null
          }
        />
      </section>
    </PortalLayout>
  );
};

export const SecurityApproved = () => (
  <SecuritySection title="Approved · awaiting exit" filter={(r) => r.status === "pending_security"} action="exit" />
);
export const SecurityExited = () => (
  <SecuritySection title="Exited · awaiting arrival" filter={(r) => r.status === "exited"} action="arrive" />
);
export const SecurityNotArrived = () => (
  <SecuritySection title="Not arrived" filter={(r) => r.status === "not_arrived"} />
);

import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { PortalLayout } from "@/components/portal/PortalLayout";
import { StatCard } from "@/components/portal/StatCard";
import { RequestTable } from "@/components/portal/RequestTable";
import { TableToolbar } from "@/components/portal/TableToolbar";
import { RequestDetailDialog } from "@/components/portal/RequestDetailDialog";
import { findParent, findStudent, useApp } from "@/store/useApp";
import { Bell, CheckCircle2, Stamp, ArrowLeft, Download, BarChart3, History, RefreshCw, XCircle } from "lucide-react";
import type { PermissionRequest } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { STUDENTS } from "@/data/mock";

const HOSTELS = Array.from(new Set(STUDENTS.map((s) => s.hostel)));

export const GatePassHome = () => {
  const { user, requests } = useApp();
  const pending = requests.filter((r) => r.status === "pending_warden_gatepass").length;
  const approved = requests.filter((r) => r.status === "pending_security" || ["approved", "exited", "arrived"].includes(r.status)).length;
  return (
    <PortalLayout>
      <section className="container py-10">
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 mb-10 border border-amber-200 shadow-sm">
          <div className="text-xs uppercase tracking-[0.22em] text-amber-700">Gate Pass Issuing Faculty</div>
          <h1 className="font-display text-4xl mt-2 mb-3 text-amber-950">Welcome, {user?.name}</h1>
          <p className="text-amber-900/80 max-w-2xl">Manage gate pass issuance and monitor approved exits. This desk is responsible for final clearance before students leave campus.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl">
          <StatCard to="/gatepass/pending" title="Pending requests" count={pending} tone="warning" highlight icon={<Bell className="h-6 w-6" />} description="Ready for gate pass issuance." />
          <StatCard to="/gatepass/approved" title="Gate pass issued" count={approved} tone="success" icon={<CheckCircle2 className="h-6 w-6" />} />
        </div>
      </section>
    </PortalLayout>
  );
};

const GatePassTable = ({ title, filter, canIssue }: { title: string; filter: (r: PermissionRequest) => boolean; canIssue: boolean }) => {
  const { requests, approve, user } = useApp();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [hostel, setHostel] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sel, setSel] = useState<PermissionRequest | null>(null);
  const [confirmIssue, setConfirmIssue] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showActivity, setShowActivity] = useState(false);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      toast({ title: "Auto-refreshed", description: `Updated at ${new Date().toLocaleTimeString()}` });
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, toast]);

  const rows = useMemo(() => requests.filter(filter).filter((r) => {
    const s = findStudent(r.studentId);
    const p = findParent(r.parentId);
    const q = search.toLowerCase();
    if (q && !`${s?.name} ${s?.regNo} ${p?.name}`.toLowerCase().includes(q)) return false;
    if (type !== "all" && r.type !== type) return false;
    if (hostel !== "all" && s?.hostel !== hostel) return false;
    if (dateFrom && r.expectedLeave && new Date(r.expectedLeave) < new Date(dateFrom)) return false;
    if (dateTo && r.expectedLeave && new Date(r.expectedLeave) > new Date(dateTo)) return false;
    return true;
  }), [requests, filter, search, type, hostel, dateFrom, dateTo]);

  return (
    <PortalLayout>
      <section className="container py-10">
        <Button variant="ghost" asChild className="-ml-3 mb-4"><Link to="/gatepass"><ArrowLeft className="h-4 w-4 mr-1" />Dashboard</Link></Button>
        <div className="text-xs uppercase tracking-[0.22em] text-accent">Gate Pass Issuing Faculty</div>
        <h1 className="font-display text-4xl mt-2 mb-6">{title}</h1>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] mb-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs uppercase tracking-[0.22em] text-muted-foreground">From</label>
              <input value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} type="date" className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs uppercase tracking-[0.22em] text-muted-foreground">To</label>
              <input value={dateTo} onChange={(event) => setDateTo(event.target.value)} type="date" className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Auto refresh</label>
              <Button variant={autoRefresh ? "default" : "outline"} onClick={() => setAutoRefresh((prev) => !prev)} className="w-full h-10">
                <RefreshCw className="mr-2 h-4 w-4" />{autoRefresh ? "On" : "Off"}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-end justify-end">
            <Button variant="outline" className="h-10" onClick={() => setShowStats((prev) => !prev)}>
              <BarChart3 className="mr-2 h-4 w-4" />{showStats ? "Hide stats" : "Show stats"}
            </Button>
            <Button variant="outline" className="h-10" onClick={() => setShowActivity((prev) => !prev)}>
              <History className="mr-2 h-4 w-4" />{showActivity ? "Hide activity" : "Activity"}
            </Button>
            <Button variant="outline" className="h-10" onClick={() => toast({ title: "Exported", description: "Gate pass list exported." })}>
              <Download className="mr-2 h-4 w-4" />Export
            </Button>
          </div>
        </div>

        <TableToolbar search={search} onSearch={setSearch} filterType={type} onFilterType={setType} filterHostel={hostel} onFilterHostel={setHostel} hostels={HOSTELS} />
        <RequestTable rows={rows} onRowClick={setSel} />

        {showStats && (
          <div className="rounded-3xl border border-border bg-muted p-6 mt-6 text-sm text-muted-foreground">
            <div className="font-semibold text-base mb-2">Request summary</div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-background p-4 shadow-sm">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Filtered requests</div>
                <div className="mt-2 text-2xl font-semibold">{rows.length}</div>
              </div>
              <div className="rounded-2xl bg-background p-4 shadow-sm">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Pending</div>
                <div className="mt-2 text-2xl font-semibold">{rows.filter((r) => r.status === "pending_warden_gatepass").length}</div>
              </div>
              <div className="rounded-2xl bg-background p-4 shadow-sm">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Ready for security</div>
                <div className="mt-2 text-2xl font-semibold">{rows.filter((r) => r.status === "pending_security").length}</div>
              </div>
            </div>
          </div>
        )}

        {showActivity && (
          <div className="rounded-3xl border border-border bg-background p-6 mt-6">
            <div className="font-semibold text-base mb-2">Recent activity</div>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="rounded-2xl bg-muted p-4">No recent gate pass actions yet.</div>
            </div>
          </div>
        )}

        <RequestDetailDialog
          request={sel}
          open={!!sel && !confirmIssue}
          onOpenChange={() => setSel(null)}
          actions={canIssue && sel && (
            <Button onClick={() => setConfirmIssue(true)} className="bg-gradient-hero text-primary-foreground">
              <Stamp className="h-4 w-4 mr-1.5" /> Issue Gate Pass
            </Button>
          )}
        />
        <Dialog open={confirmIssue} onOpenChange={setConfirmIssue}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Are you sure you want to issue this gate pass?</DialogTitle>
              <DialogDescription>The student will be cleared to exit.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmIssue(false)}>Go back</Button>
              <Button onClick={() => { if (!sel) return; approve(sel.id, "gatepass", user?.name || "Gate Pass"); toast({ title: "Gate Pass Issued" }); setConfirmIssue(false); setSel(null); }} className="bg-gradient-hero text-primary-foreground">Yes, issue</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </PortalLayout>
  );
};

export const GatePassPending = () => (
  <GatePassTable title="Pending requests" filter={(r) => r.status === "pending_warden_gatepass"} canIssue />
);
export const GatePassApproved = () => (
  <GatePassTable title="Gate pass issued" filter={(r) => r.status === "pending_security" || ["approved", "exited", "arrived"].includes(r.status)} canIssue={false} />
);

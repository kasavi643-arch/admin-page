import { useMemo, useState, useEffect, useCallback } from "react";
import { PortalLayout } from "@/components/portal/PortalLayout";
import { RequestTable } from "@/components/portal/RequestTable";
import { RequestDetailDialog } from "@/components/portal/RequestDetailDialog";
import { findParent, findStudent, useApp } from "@/store/useApp";
import type { PermissionRequest, Role, RequestStatus } from "@/types/domain";
import { ROLE_LABELS } from "@/types/domain";
import { STUDENTS } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Check, X, ArrowLeft, Download, RefreshCw, ChevronLeft, ChevronRight, BarChart3, History, ArrowUpDown, ArrowUp, ArrowDown, XCircle, Filter } from "lucide-react";
import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface Props {
  role: Role;
  title: string;
  basePath: string;
  filter: (r: PermissionRequest) => boolean;
  variant: "pending" | "approved" | "rejected" | "not_arrived";
}

const HOSTELS = Array.from(new Set(STUDENTS.map((s) => s.hostel)));
const ITEMS_PER_PAGE = 10;

interface ActivityLog {
  id: string;
  action: "approved" | "rejected";
  requestId: string;
  role: Role;
  by: string;
  reason?: string;
  timestamp: string;
}

// Clean compact toolbar
const CompactToolbar = ({
  search, onSearch,
  type, onType,
  hostel, onHostel,
  dateFrom, onDateFrom,
  dateTo, onDateTo,
  hostels,
  selectedCount,
  onBulkApprove,
  onBulkReject,
  onExport,
  onStats,
  onActivity,
  autoRefresh,
  onToggleAutoRefresh,
  showBulkActions,
}: {
  search: string;
  onSearch: (v: string) => void;
  type: string;
  onType: (v: string) => void;
  hostel: string;
  onHostel: (v: string) => void;
  dateFrom: string;
  onDateFrom: (v: string) => void;
  dateTo: string;
  onDateTo: (v: string) => void;
  hostels: string[];
  selectedCount: number;
  onBulkApprove: () => void;
  onBulkReject: () => void;
  onExport: () => void;
  onStats: () => void;
  onActivity: () => void;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  showBulkActions: boolean;
}) => {
  const hasFilters = search || type !== "all" || hostel !== "all" || dateFrom || dateTo;
  
  const clearFilters = () => {
    onSearch("");
    onType("all");
    onHostel("all");
    onDateFrom("");
    onDateTo("");
  };

  return (
    <div className="space-y-3">
      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-[280px]">
          <input
            type="text"
            placeholder="Search student, parent..."
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full h-9 pl-3 pr-8 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {search && (
            <button onClick={() => onSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <XCircle className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          value={type}
          onChange={(e) => onType(e.target.value)}
          className="h-9 px-3 border rounded-md text-sm bg-background"
        >
          <option value="all">All Types</option>
          <option value="day_out">Day Out</option>
          <option value="night_out">Night Out</option>
          <option value="special">Special</option>
        </select>

        <select
          value={hostel}
          onChange={(e) => onHostel(e.target.value)}
          className="h-9 px-3 border rounded-md text-sm bg-background"
        >
          <option value="all">All Hostels</option>
          {hostels.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => onDateFrom(e.target.value)}
          className="h-9 px-2 border rounded-md text-sm w-[140px]"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => onDateTo(e.target.value)}
          className="h-9 px-2 border rounded-md text-sm w-[140px]"
        />

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground h-9">
            <XCircle className="h-4 w-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Actions row */}
      <div className="flex flex-wrap items-center gap-2">
        {showBulkActions && selectedCount > 0 && (
          <>
            <Button size="sm" onClick={onBulkApprove} className="bg-green-600 hover:bg-green-700 text-white">
              <Check className="h-4 w-4 mr-1" /> Approve ({selectedCount})
            </Button>
            <Button size="sm" variant="destructive" onClick={onBulkReject}>
              <X className="h-4 w-4 mr-1" /> Reject ({selectedCount})
            </Button>
            <div className="w-px h-6 bg-border mx-1" />
          </>
        )}

        <Button size="sm" variant="outline" onClick={onExport}>
          <Download className="h-4 w-4 mr-1" /> Export
        </Button>

        <Button size="sm" variant="outline" onClick={onStats}>
          <BarChart3 className="h-4 w-4 mr-1" /> Stats
        </Button>

        <Button size="sm" variant="outline" onClick={onActivity}>
          <History className="h-4 w-4 mr-1" /> Activity
        </Button>

        <Button
          size="sm"
          variant={autoRefresh ? "default" : "outline"}
          onClick={onToggleAutoRefresh}
          className={cn(autoRefresh && "bg-blue-600 hover:bg-blue-700")}
        >
          <RefreshCw className={cn("h-4 w-4 mr-1", autoRefresh && "animate-spin")} />
          {autoRefresh ? "Auto ON" : "Auto OFF"}
        </Button>

        {hasFilters && (
          <Badge variant="secondary" className="ml-1">
            <Filter className="h-3 w-3 mr-1" /> Filtered
          </Badge>
        )}
      </div>
    </div>
  );
};

// Compact pagination
const CompactPagination = ({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (p: number) => void;
}) => {
  const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const end = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);
  
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">
        {start}-{end} of {totalItems}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-8 w-8 p-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let pageNum: number;
          if (totalPages <= 5) {
            pageNum = i + 1;
          } else if (currentPage <= 3) {
            pageNum = i + 1;
          } else if (currentPage >= totalPages - 2) {
            pageNum = totalPages - 4 + i;
          } else {
            pageNum = currentPage - 2 + i;
          }
          return (
            <Button
              key={pageNum}
              variant={currentPage === pageNum ? "default" : "outline"}
              size="sm"
              onClick={() => onPageChange(pageNum)}
              className="h-8 w-8 p-0"
            >
              {pageNum}
            </Button>
          );
        })}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-8 w-8 p-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export const StaffTablePage = ({ role, title, basePath, filter, variant }: Props) => {
  const { user, requests, approve, reject, updateRequest } = useApp();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [hostel, setHostel] = useState("all");
  const [sel, setSel] = useState<PermissionRequest | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [reason, setReason] = useState("");
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkApproveOpen, setBulkApproveOpen] = useState(false);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);
  const [bulkReason, setBulkReason] = useState("");
  
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);
  
  const [sortCol, setSortCol] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  
  const [activityLog, setActivityLog] = useState<ActivityLog[]>([]);
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      toast({ title: "Auto-refreshed", description: `Updated at ${new Date().toLocaleTimeString()}` });
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, toast]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "a" && !e.ctrlKey && !e.metaKey && sel && variant === "pending") {
        e.preventDefault();
        setConfirmApprove(true);
      }
      if (e.key === "r" && !e.ctrlKey && !e.metaKey && sel && variant === "pending") {
        e.preventDefault();
        setRejectOpen(true);
      }
      if (e.key === "Escape") {
        setSel(null);
        setRejectOpen(false);
        setConfirmReject(false);
        setConfirmApprove(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sel, variant]);

  const addActivity = useCallback((action: "approved" | "rejected", requestId: string, reason?: string) => {
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      action,
      requestId,
      role,
      by: user?.name || ROLE_LABELS[role],
      reason,
      timestamp: new Date().toISOString(),
    };
    setActivityLog((prev) => [log, ...prev].slice(0, 100));
  }, [role, user]);

  const rows = useMemo(() => {
    return requests
      .filter(filter)
      .filter((r) => {
        const s = findStudent(r.studentId);
        const p = findParent(r.parentId);
        const q = search.toLowerCase();
        if (user?.role === "hod" && user.department && s?.department !== user.department) return false;
        if (q && !`${s?.name} ${s?.regNo} ${p?.name}`.toLowerCase().includes(q)) return false;
        if (type !== "all" && r.type !== type) return false;
        if (hostel !== "all" && s?.hostel !== hostel) return false;
        if (dateFrom && r.expectedLeave && new Date(r.expectedLeave) < new Date(dateFrom)) return false;
        if (dateTo && r.expectedLeave && new Date(r.expectedLeave) > new Date(dateTo)) return false;
        return true;
      })
      .sort((a, b) => {
        let aVal: string | number = "";
        let bVal: string | number = "";
        
        switch (sortCol) {
          case "student":
            aVal = findStudent(a.studentId)?.name || "";
            bVal = findStudent(b.studentId)?.name || "";
            break;
          case "regNo":
            aVal = findStudent(a.studentId)?.regNo || "";
            bVal = findStudent(b.studentId)?.regNo || "";
            break;
          case "createdAt":
            aVal = new Date(a.createdAt).getTime();
            bVal = new Date(b.createdAt).getTime();
            break;
          case "expectedLeave":
            aVal = a.expectedLeave ? new Date(a.expectedLeave).getTime() : 0;
            bVal = b.expectedLeave ? new Date(b.expectedLeave).getTime() : 0;
            break;
          default:
            return 0;
        }
        
        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        return sortDir === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      });
  }, [requests, filter, search, type, hostel, dateFrom, dateTo, sortCol, sortDir]);

  const totalPages = Math.ceil(rows.length / ITEMS_PER_PAGE);
  const paginatedRows = rows.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const handleConfirmApprove = () => {
    if (!sel) return;

    // Check permission limit for special and night_out types
    if (sel.type === "special" || sel.type === "night_out") {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1; // 1-12
      
      // Semester 1: Jan-Jun, Semester 2: Jul-Dec
      const semesterStart = currentMonth <= 6 
        ? new Date(currentYear, 0, 1) // Jan 1
        : new Date(currentYear, 6, 1); // Jul 1
      const semesterEnd = currentMonth <= 6 
        ? new Date(currentYear, 5, 30, 23, 59, 59) // Jun 30
        : new Date(currentYear, 11, 31, 23, 59, 59); // Dec 31
      
      const semesterPermissions = requests.filter(r => {
        const requestDate = new Date(r.createdAt);
        return r.studentId === sel.studentId && 
               r.type === sel.type &&
               requestDate >= semesterStart && 
               requestDate <= semesterEnd &&
               r.status !== "rejected"; // Don't count rejected requests
      }).length;
      
      if (semesterPermissions > 3) {
        toast({ 
          title: "Cannot Approve", 
          description: `This student has already used 3 ${sel.type === "special" ? "Special Permission" : "Night Out"} permissions this semester.`,
          variant: "destructive"
        });
        setConfirmApprove(false);
        return;
      }
    }

    approve(sel.id, role, user?.name || ROLE_LABELS[role]);
    addActivity("approved", sel.id);
    toast({ title: "Approved", description: `Forwarded to next approver.` });
    setConfirmApprove(false);
    setSel(null);
  };

  const handleBulkApprove = () => {
    const approvedIds: string[] = [];
    const blockedIds: string[] = [];

    selectedIds.forEach((id) => {
      const request = requests.find(r => r.id === id);
      if (!request) return;

      // Check permission limit for special and night_out types
      if (request.type === "special" || request.type === "night_out") {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1; // 1-12
        
        // Semester 1: Jan-Jun, Semester 2: Jul-Dec
        const semesterStart = currentMonth <= 6 
          ? new Date(currentYear, 0, 1) // Jan 1
          : new Date(currentYear, 6, 1); // Jul 1
        const semesterEnd = currentMonth <= 6 
          ? new Date(currentYear, 5, 30, 23, 59, 59) // Jun 30
          : new Date(currentYear, 11, 31, 23, 59, 59); // Dec 31
        
        const semesterPermissions = requests.filter(r => {
          const requestDate = new Date(r.createdAt);
          return r.studentId === request.studentId && 
                 r.type === request.type &&
                 requestDate >= semesterStart && 
                 requestDate <= semesterEnd &&
                 r.status !== "rejected"; // Don't count rejected requests
        }).length;
        
        if (semesterPermissions > 3) {
          blockedIds.push(id);
          return;
        }
      }

      approve(id, role, user?.name || ROLE_LABELS[role]);
      addActivity("approved", id);
      approvedIds.push(id);
    });

    if (approvedIds.length > 0) {
      toast({ title: "Bulk Approved", description: `${approvedIds.length} requests approved.` });
    }
    if (blockedIds.length > 0) {
      toast({ 
        title: "Some requests blocked", 
        description: `${blockedIds.length} requests exceeded semester limit.`,
        variant: "destructive"
      });
    }

    setSelectedIds(new Set());
    setBulkApproveOpen(false);
  };

  const handleBulkReject = () => {
    if (!bulkReason.trim()) return;
    selectedIds.forEach((id) => {
      reject(id, role, bulkReason.trim());
      addActivity("rejected", id, bulkReason.trim());
    });
    toast({ title: "Bulk Rejected", description: `${selectedIds.size} requests rejected.` });
    setSelectedIds(new Set());
    setBulkRejectOpen(false);
    setBulkReason("");
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedRows.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedRows.map((r) => r.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const exportCSV = () => {
    const headers = ["Parent", "Reg No", "Student", "Hostel", "Type", "Destination", "Expected Leave", "Expected Return", "Status"];
    const csvData = rows.map((r) => {
      const s = findStudent(r.studentId);
      const p = findParent(r.parentId);
      return [
        p?.name || "",
        s?.regNo || "",
        s?.name || "",
        s?.hostel || "",
        r.type,
        r.destination,
        r.expectedLeave ? new Date(r.expectedLeave).toLocaleString() : "",
        r.expectedReturn ? new Date(r.expectedReturn).toLocaleString() : "",
        r.status,
      ].join(",");
    });
    const csv = [headers.join(","), ...csvData].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${role}-requests-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: `${rows.length} records exported to CSV.` });
  };

  const stats = useMemo(() => {
    const filtered = requests.filter(filter);
    return {
      total: filtered.length,
      pending: filtered.filter((r) => r.status.startsWith("pending")).length,
      approved: filtered.filter((r) => ["approved", "exited", "arrived"].includes(r.status)).length,
      rejected: filtered.filter((r) => r.status === "rejected").length,
    };
  }, [requests, filter]);

  const openReject = (r: PermissionRequest) => {
    setSel(r);
    setRejectOpen(true);
  };
  const handleReject = () => {
    setRejectOpen(false);
    setConfirmReject(true);
  };
  const handleConfirmReject = () => {
    if (!sel || !reason.trim()) return;
    reject(sel.id, role, reason.trim());
    addActivity("rejected", sel.id, reason.trim());
    toast({ title: "Rejected", description: "Reason recorded; parent will see it." });
    setConfirmReject(false);
    setReason("");
    setSel(null);
  };

  const handleMarkNotArrived = () => {
    if (!sel) return;
    updateRequest(sel.id, { status: "not_arrived" });
    toast({ title: "Marked as not arrived" });
    setSel(null);
  };

  const pendingActions = variant === "pending" && sel && (
    <>
      <Button variant="outline" onClick={() => setRejectOpen(true)} className="text-destructive border-destructive/40 hover:bg-destructive/10">
        <X className="h-4 w-4 mr-1.5" /> Reject
      </Button>
      <Button onClick={() => setConfirmApprove(true)} className="bg-gradient-hero text-primary-foreground">
        <Check className="h-4 w-4 mr-1.5" /> Approve
      </Button>
    </>
  );

  const notArrivedActions = variant === "not_arrived" && sel && role === "warden" && (
    <Button onClick={handleMarkNotArrived} variant="outline" className="text-destructive border-destructive/40">
      <X className="h-4 w-4 mr-1.5" /> Mark as Not Arrived
    </Button>
  );

  return (
    <PortalLayout>
      <section className="container py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <Button variant="ghost" asChild className="-ml-3 mb-2"><Link to={basePath}><ArrowLeft className="h-4 w-4 mr-1" />Dashboard</Link></Button>
            <div className="text-xs uppercase tracking-[0.22em] text-accent">{ROLE_LABELS[role]}</div>
            <h1 className="font-display text-3xl mt-1">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Total: {stats.total}</Badge>
            {variant === "pending" && stats.pending > 0 && (
              <Badge className="bg-yellow-500 text-white">Pending: {stats.pending}</Badge>
            )}
          </div>
        </div>

        {/* Compact Toolbar */}
        <CompactToolbar
          search={search} onSearch={setSearch}
          type={type} onType={setType}
          hostel={hostel} onHostel={setHostel}
          dateFrom={dateFrom} onDateFrom={setDateFrom}
          dateTo={dateTo} onDateTo={setDateTo}
          hostels={HOSTELS}
          selectedCount={selectedIds.size}
          onBulkApprove={() => setBulkApproveOpen(true)}
          onBulkReject={() => setBulkRejectOpen(true)}
          onExport={exportCSV}
          onStats={() => setShowStats(true)}
          onActivity={() => setShowActivityLog(true)}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh(!autoRefresh)}
          showBulkActions={variant === "pending"}
        />

        {/* Bulk select */}
        {variant === "pending" && (
          <div className="flex items-center gap-2 mb-3 p-2 bg-muted/50 rounded-md">
            <Checkbox 
              checked={selectedIds.size === paginatedRows.length && paginatedRows.length > 0} 
              onCheckedChange={toggleSelectAll} 
            />
            <span className="text-sm">Select all</span>
            <span className="text-sm text-muted-foreground">({selectedIds.size})</span>
          </div>
        )}

        {/* Table */}
        <RequestTable
          rows={paginatedRows}
          onRowClick={setSel}
          rejection={variant === "rejected"}
          selectedIds={variant === "pending" ? selectedIds : undefined}
          onToggleSelect={variant === "pending" ? toggleSelect : undefined}
          sortCol={sortCol}
          sortDir={sortDir}
          onSort={handleSort}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4">
            <CompactPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={rows.length}
              onPageChange={setCurrentPage}
            />
          </div>
        )}

        <RequestDetailDialog request={sel} open={!!sel && !rejectOpen && !confirmReject && !confirmApprove} onOpenChange={() => setSel(null)} actions={<>{pendingActions}{notArrivedActions}</>} />

        {/* Dialogs */}
        <Dialog open={confirmApprove} onOpenChange={setConfirmApprove}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Approval</DialogTitle>
              <DialogDescription>Forward this request to next approver?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmApprove(false)}>Cancel</Button>
              <Button onClick={handleConfirmApprove} className="bg-gradient-hero text-primary-foreground">Approve</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reason for Rejection</DialogTitle>
              <DialogDescription>Visible to parent.</DialogDescription>
            </DialogHeader>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." rows={3} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
              <Button onClick={handleReject} disabled={!reason.trim()} variant="destructive">Continue</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmReject} onOpenChange={setConfirmReject}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Rejection</DialogTitle>
              <DialogDescription>Cannot be undone.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmReject(false)}>Go back</Button>
              <Button variant="destructive" onClick={handleConfirmReject}>Reject</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={bulkApproveOpen} onOpenChange={setBulkApproveOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bulk Approve</DialogTitle>
              <DialogDescription>Approve {selectedIds.size} requests?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkApproveOpen(false)}>Cancel</Button>
              <Button onClick={handleBulkApprove} className="bg-green-600 text-white">Approve All</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={bulkRejectOpen} onOpenChange={setBulkRejectOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bulk Reject</DialogTitle>
              <DialogDescription>Reason for {selectedIds.size} requests:</DialogDescription>
            </DialogHeader>
            <Textarea value={bulkReason} onChange={(e) => setBulkReason(e.target.value)} placeholder="Reason..." rows={3} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkRejectOpen(false)}>Cancel</Button>
              <Button onClick={handleBulkReject} disabled={!bulkReason.trim()} variant="destructive">Reject All</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showStats} onOpenChange={setShowStats}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Statistics</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 p-4">
              <div className="p-4 bg-muted rounded-lg text-center">
                <div className="text-3xl font-bold">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </div>
              <div className="p-4 bg-yellow-100 dark:bg-yellow-900 rounded-lg text-center">
                <div className="text-3xl font-bold text-yellow-700">{stats.pending}</div>
                <div className="text-sm text-muted-foreground">Pending</div>
              </div>
              <div className="p-4 bg-green-100 dark:bg-green-900 rounded-lg text-center">
                <div className="text-3xl font-bold text-green-700">{stats.approved}</div>
                <div className="text-sm text-muted-foreground">Approved</div>
              </div>
              <div className="p-4 bg-red-100 dark:bg-red-900 rounded-lg text-center">
                <div className="text-3xl font-bold text-red-700">{stats.rejected}</div>
                <div className="text-sm text-muted-foreground">Rejected</div>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex h-6 rounded overflow-hidden">
                <div className="bg-yellow-500" style={{ width: `${stats.total ? (stats.pending / stats.total) * 100 : 0}%` }} />
                <div className="bg-green-500" style={{ width: `${stats.total ? (stats.approved / stats.total) * 100 : 0}%` }} />
                <div className="bg-red-500" style={{ width: `${stats.total ? (stats.rejected / stats.total) * 100 : 0}%` }} />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Pending {stats.pending}</span>
                <span>Approved {stats.approved}</span>
                <span>Rejected {stats.rejected}</span>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showActivityLog} onOpenChange={setShowActivityLog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Activity Log</DialogTitle>
            </DialogHeader>
            <div className="max-h-96 overflow-y-auto">
              {activityLog.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No activity yet</p>
              ) : (
                <div className="space-y-2">
                  {activityLog.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-2 border rounded">
                      <div className={cn("px-2 py-1 rounded text-xs font-medium", log.action === "approved" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                        {log.action === "approved" ? "Approved" : "Rejected"}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm">by {log.by}</div>
                        {log.reason && <div className="text-xs text-muted-foreground">{log.reason}</div>}
                        <div className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </PortalLayout>
  );
};

export const isPendingFor = (status: RequestStatus) => (r: PermissionRequest) => r.status === status;

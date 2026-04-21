import { create } from "zustand";
import { persist } from "zustand/middleware";
import { REQUESTS, STAFF, STUDENTS, PARENTS } from "@/data/mock";
import type { PermissionRequest, Role } from "@/types/domain";

type SessionUser = {
  role: Role;
  name: string;
  email: string;
  parentId?: string;
};

interface AppState {
  user: SessionUser | null;
  requests: PermissionRequest[];
  students: typeof STUDENTS;
  login: (role: Role) => void;
  logout: () => void;
  addRequest: (r: Omit<PermissionRequest, "id" | "createdAt" | "status" | "approvals" | "permissionCount">) => void;
  updateRequest: (id: string, patch: Partial<PermissionRequest>) => void;
  approve: (id: string, role: Role, by: string) => void;
  reject: (id: string, role: Role, reason: string) => void;
  removeRequest: (id: string) => void;
  addStudent: (student: Omit<typeof STUDENTS[number], "id">) => void;
  updateStudent: (id: string, patch: Partial<typeof STUDENTS[number]>) => void;
}

// Email notification simulation - logs to console
const sendEmailNotification = (
  to: string,
  toName: string,
  subject: string,
  body: string
) => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                    EMAIL NOTIFICATION                       ║
╠════════════════════════════════════════════════════════════╣
║  To: ${toName} <${to}>
║  Subject: ${subject}
║────────────────────────────────────────────────────────────║
║  ${body}
╚════════════════════════════════════════════════════════════╝
  `);
};

// Get next approvers based on current status
const getNextApprovers = (
  currentStatus: PermissionRequest["status"],
  requestType: PermissionRequest["type"]
): { role: Role; name: string; email: string }[] => {
  // Special permission: HOD -> Dean -> (Warden + GatePass) -> Security -> approved
  // Day/Night out: Dean -> (Warden + GatePass) -> Security -> approved
  
  switch (currentStatus) {
    case "pending_hod":
      // HOD approves -> send to Dean
      return [{ role: "dean", ...STAFF.dean }];
    case "pending_dean":
      // Dean approves -> send to Warden AND GatePass (both at same time)
      return [
        { role: "warden", ...STAFF.warden },
        { role: "gatepass", ...STAFF.gatepass },
      ];
    case "pending_warden_gatepass":
      // Both Warden & GatePass approved -> send to Security
      return [{ role: "security", ...STAFF.security }];
    case "pending_security":
      // Security approved -> final approval (no next approver)
      return [];
    default:
      return [];
  }
};

// Send approval notifications
const sendApprovalNotifications = (
  request: PermissionRequest,
  approvedBy: { role: Role; name: string; email: string },
  nextApprovers: { role: Role; name: string; email: string }[]
) => {
  const student = STUDENTS.find((s) => s.id === request.studentId);
  if (!student) return;

  const requestTypeLabel = request.type === "special" ? "Special Permission" : 
                          request.type === "day_out" ? "Day Out" : "Night Out";

  // Notify next approvers
  nextApprovers.forEach((approver) => {
    sendEmailNotification(
      approver.email,
      approver.name,
      `Action Required: ${requestTypeLabel} Request - ${student.name}`,
      `A ${requestTypeLabel} request from ${student.name} (Reg No: ${student.regNo}) has been approved by ${approvedBy.name}.
      
Request Details:
- Type: ${requestTypeLabel}
- Student: ${student.name}
- Hostel: ${student.hostel}, Room: ${student.room}
- Outing Date: ${new Date(request.expectedLeave).toLocaleDateString()}
- Reason: ${request.destination}

Please review and approve at your earliest convenience.`
    );
  });
};

// Send final approval notification to security
const sendFinalApprovalNotification = (request: PermissionRequest) => {
  const student = STUDENTS.find((s) => s.id === request.studentId);
  if (!student) return;

  const requestTypeLabel = request.type === "special" ? "Special Permission" : 
                          request.type === "day_out" ? "Day Out" : "Night Out";

  sendEmailNotification(
    STAFF.security.email,
    STAFF.security.name,
    `Approved: ${requestTypeLabel} Request - ${student.name}`,
    `A ${requestTypeLabel} request from ${student.name} has been fully approved and is ready for gate pass issuance.

Request Details:
- Type: ${requestTypeLabel}
- Student: ${student.name}
- Reg No: ${student.regNo}
- Hostel: ${student.hostel}, Room: ${student.room}
- Outing Date: ${new Date(request.expectedLeave).toLocaleDateString()}
- Return Date: ${new Date(request.expectedReturn).toLocaleDateString()}

All approvals completed. Please proceed with gate pass issuance.`
  );
};

const nextStatusOnApprove = (current: PermissionRequest["status"], type: PermissionRequest["type"]): PermissionRequest["status"] => {
  // Special permission flow: HOD -> Dean -> (Warden + GatePass) -> Security -> approved
  // Day/Night out flow: Dean -> (Warden + GatePass) -> Security -> approved
  
  switch (current) {
    case "pending_hod": return "pending_dean";
    case "pending_dean": return "pending_warden_gatepass"; // Both Warden & GatePass need to approve
    case "pending_warden_gatepass": return "pending_security";
    case "pending_security": return "approved";
    default: return current;
  }
};

// Check if current status needs approval from multiple roles
const requiresMultipleApprovals = (status: PermissionRequest["status"]): boolean => {
  return status === "pending_warden_gatepass";
};

// Get all roles that need to approve at current status
const getRequiredApproversForStatus = (status: PermissionRequest["status"]): Role[] => {
  switch (status) {
    case "pending_warden_gatepass":
      return ["warden", "gatepass"];
    case "pending_security":
      return ["security"];
    default:
      return [];
  }
};

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      requests: REQUESTS,
      students: STUDENTS,
            addStudent: (student) =>
              set((s) => {
                const newStudent = { ...student, id: `student-${Date.now()}` };
                return { students: [...s.students, newStudent] };
              }),
            updateStudent: (id, patch) =>
              set((s) => ({ students: s.students.map((stu) => stu.id === id ? { ...stu, ...patch } : stu) })),
      login: (role) => {
        const userMap: Record<Role, SessionUser> = {
          parent: { role, name: PARENTS[0].name, email: PARENTS[0].email, parentId: PARENTS[0].id },
          dean: { role, ...STAFF.dean },
          hod: { role, ...STAFF.hod_cs },
          warden: { role, ...STAFF.warden },
          gatepass: { role, ...STAFF.gatepass },
          security: { role, ...STAFF.security },
          admin: { role, ...STAFF.admin },
        };
        set({ user: userMap[role] });
      },
      logout: () => set({ user: null }),
      addRequest: (r) =>
        set((s) => {
          const initial: PermissionRequest["status"] = r.type === "special" ? "pending_hod" : "pending_dean";
          const studentReqCount = s.requests.filter(
            (x) => x.studentId === r.studentId && x.type === r.type
          ).length;
          const newReq: PermissionRequest = {
            ...r,
            id: `r${Date.now()}`,
            createdAt: new Date().toISOString(),
            status: initial,
            approvals: [],
            permissionCount: studentReqCount + 1,
          };
          return { requests: [newReq, ...s.requests] };
        }),
      updateRequest: (id, patch) =>
        set((s) => ({ requests: s.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      approve: (id, role, roleName) =>
        set((s) => {
          const request = s.requests.find((r) => r.id === id);
          if (!request) return s;

          // Check if this role has already approved
          const alreadyApproved = request.approvals.some((a) => a.role === role);
          if (alreadyApproved) return s;

          // For pending_warden_gatepass, need BOTH warden and gatepass to approve
          let newStatus: PermissionRequest["status"];
          if (request.status === "pending_warden_gatepass") {
            // Check which roles have approved
            const approvedRoles = request.approvals.map((a) => a.role);
            const neededRoles: Role[] = ["warden", "gatepass"];
            
            // Add current approval
            const allApprovals = [...approvedRoles, role];
            
            // Check if both warden and gatepass have approved
            const hasWardenApproval = allApprovals.includes("warden");
            const hasGatepassApproval = allApprovals.includes("gatepass");
            
            if (hasWardenApproval && hasGatepassApproval) {
              newStatus = "pending_security";
            } else {
              // Stay at pending_warden_gatepass until both approve
              newStatus = "pending_warden_gatepass";
            }
          } else {
            newStatus = nextStatusOnApprove(request.status, request.type);
          }

          const approverInfo = { role, name: roleName, email: s.user?.email || "" };

          // Get next approvers and send notifications
          const nextApprovers = getNextApprovers(request.status, request.type);
          
          // Send notifications (will be logged to console)
          if (nextApprovers.length > 0) {
            sendApprovalNotifications(request, approverInfo, nextApprovers);
          } else if (newStatus === "approved") {
            sendFinalApprovalNotification(request);
          }

          return {
            requests: s.requests.map((r) =>
              r.id === id
                ? {
                    ...r,
                    status: newStatus,
                    approvals: [...r.approvals, { role, by: roleName, at: new Date().toISOString() }],
                  }
                : r
            ),
          };
        }),
      reject: (id, role, reason) =>
        set((s) => ({
          requests: s.requests.map((r) =>
            r.id === id ? { ...r, status: "rejected", rejectedBy: role, rejectionReason: reason } : r
          ),
        })),
      removeRequest: (id) => set((s) => ({ requests: s.requests.filter((r) => r.id !== id) })),
    }),
    { name: "wcc-portal", partialize: (s) => ({ user: s.user, requests: s.requests }) }
  )
);

export const findStudent = (id: string) => STUDENTS.find((s) => s.id === id);
export const findParent = (id: string) => PARENTS.find((p) => p.id === id);

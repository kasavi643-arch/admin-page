import { create } from "zustand";
import { persist } from "zustand/middleware";
import { REQUESTS, STAFF, STUDENTS, PARENTS, type StaffMember } from "@/data/mock";
import type { PermissionRequest, Role } from "@/types/domain";
import { ROLE_LABELS } from "@/types/domain";
import { useNotifications, createNotificationMessage } from "./useNotifications";
import { sendEmailNotification } from "@/lib/email";

type SessionUser = {
  role: Role;
  name: string;
  email: string;
  parentId?: string;
  department?: string;
};

interface AppState {
  user: SessionUser | null;
  requests: PermissionRequest[];
  students: typeof STUDENTS;
  parents: typeof PARENTS;
  login: (role: Role) => boolean;
  logout: () => void;
  addRequest: (r: Omit<PermissionRequest, "id" | "createdAt" | "status" | "approvals" | "permissionCount">) => void;
  updateRequest: (id: string, patch: Partial<PermissionRequest>) => void;
  approve: (id: string, role: Role, by: string) => void;
  reject: (id: string, role: Role, reason: string) => void;
  removeRequest: (id: string) => void;
  addStudent: (student: Omit<typeof STUDENTS[number], "id">) => void;
  updateStudent: (id: string, patch: Partial<typeof STUDENTS[number]>) => void;
  addParent: (parent: Omit<typeof PARENTS[number], "id">) => void;
  staff: Record<string, StaffMember>;
  addStaff: (id: string, staff: StaffMember) => void;
  updateStaff: (id: string, patch: Partial<StaffMember>) => void;
}

const sendEmailNotification = async (
  to: string,
  toName: string,
  subject: string,
  body: string
) => {
  const result = await sendEmailNotification(to, toName, subject, body);
  if (!result.success && !result.fallback) {
    console.warn("Email sending failed, logged to console instead");
  }
  return result;
};

// Find user by email from mock data
const findUserByEmail = (email: string): SessionUser | null => {
  // Check parents
  const parent = PARENTS.find(p => p.email === email);
  if (parent) {
    return {
      role: "parent",
      name: parent.name,
      email: parent.email,
      parentId: parent.id
    };
  }

  // Check staff
  const staffEntry = Object.entries(STAFF).find(([key, staff]) => staff.email === email);
  if (staffEntry) {
    const [key, staff] = staffEntry;
    return {
      role: staff.role,
      name: staff.name,
      email: staff.email,
      department: staff.department
    };
  }

  return null;
};

export { findUserByEmail };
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
    (set, get) => ({
      user: null,
      requests: REQUESTS,
      students: STUDENTS,
      parents: PARENTS,
      staff: STAFF,
      addStudent: (student) =>
        set((s) => {
          const newStudent = { ...student, id: `student-${Date.now()}` };
          return { students: [...s.students, newStudent] };
        }),
      addStaff: (id, staff) =>
        set((s) => ({ staff: { ...s.staff, [id]: staff } })),
      updateStaff: (id, patch) =>
        set((s) => ({ staff: { ...s.staff, [id]: { ...s.staff[id], ...patch } } })),
      updateStudent: (id, patch) =>
        set((s) => ({ students: s.students.map((stu) => stu.id === id ? { ...stu, ...patch } : stu) })),
      addParent: (parent) =>
        set((s) => {
          const newParent = { ...parent, id: `parent-${Date.now()}` };
          return { parents: [...s.parents, newParent] };
        }),
      login: (role) => {
        // Create demo user based on role
        let demoUser: SessionUser;
        
        if (role === "parent") {
          demoUser = {
            role: "parent",
            name: "Demo Parent",
            email: "demo.parent@wcc.edu.in",
            parentId: "demo-parent"
          };
        } else {
          // For staff roles, find the first staff member with that role
          const staffEntry = Object.entries(STAFF).find(([key, staff]) => staff.role === role);
          if (staffEntry) {
            const [key, staff] = staffEntry;
            demoUser = {
              role: staff.role,
              name: staff.name,
              email: staff.email,
              department: staff.department
            };
          } else {
            return false; // Role not found
          }
        }
        
        set({ user: demoUser });
        return true;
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

          // Check permission limit for special and night_out types separately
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
            
            const semesterPermissions = s.requests.filter(r => {
              const requestDate = new Date(r.createdAt);
              return r.studentId === request.studentId && 
                     r.type === request.type &&
                     requestDate >= semesterStart && 
                     requestDate <= semesterEnd &&
                     r.status !== "rejected"; // Don't count rejected requests
            }).length;
            
            if (semesterPermissions > 3) {
              // Don't allow approval if limit exceeded
              return s;
            }
          }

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

          const student = STUDENTS.find((st) => st.id === request.studentId);

          // Get next approvers and send notifications
          const nextApprovers = getNextApprovers(request.status, request.type);
          
          // Send notifications (Supabase if configured, else console fallback)
          if (nextApprovers.length > 0) {
            sendApprovalNotifications(request, approverInfo, nextApprovers);

            const parent = PARENTS.find((p) => p.id === request.parentId);
            if (parent && student) {
              void sendEmailNotification(
                parent.email,
                parent.name,
                `Request forwarded: ${student.name}`,
                `Your child's request for ${request.type === "special" ? "Special Permission" : request.type === "day_out" ? "Day Out" : "Night Out"} has been approved by ${approverInfo.name} and forwarded to ${nextApprovers.map((a) => a.name).join(", ")}.`
              );
            }
          } else if (newStatus === "approved") {
            sendFinalApprovalNotification(request);
            const parent = PARENTS.find((p) => p.id === request.parentId);
            if (parent && student) {
              void sendEmailNotification(
                parent.email,
                parent.name,
                `Request approved: ${student.name}`,
                `Your child's request has been fully approved and is ready for gate pass issuance.`
              );
            }
          }

          // Add in-app notification
          if (student) {
            const requestTypeLabel = request.type === "special" ? "Special Permission" : 
                                    request.type === "day_out" ? "Day Out" : "Night Out";
            
            if (newStatus === "approved") {
              useNotifications.getState().addNotification(
                createNotificationMessage("approval", student.name, requestTypeLabel, "Fully approved")
              );
            } else {
              useNotifications.getState().addNotification(
                createNotificationMessage("info", student.name, requestTypeLabel, `Forwarded to ${nextApprovers.map(a => a.name).join(", ")}`)
              );
            }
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
        set((s) => {
          const request = s.requests.find((r) => r.id === id);
          const student = request ? STUDENTS.find((st) => st.id === request.studentId) : null;
          const parent = request ? PARENTS.find((p) => p.id === request.parentId) : null;
          
          if (student && parent) {
            const requestTypeLabel = request!.type === "special" ? "Special Permission" : 
                                    request!.type === "day_out" ? "Day Out" : "Night Out";
            void sendEmailNotification(
              parent.email,
              parent.name,
              `Request rejected: ${student.name}`,
              `Your child's ${requestTypeLabel} request was rejected by ${ROLE_LABELS[role]}. Reason: ${reason}`
            );
          }

          // Add rejection notification
          if (student) {
            const requestTypeLabel = request!.type === "special" ? "Special Permission" : 
                                    request!.type === "day_out" ? "Day Out" : "Night Out";
            useNotifications.getState().addNotification(
              createNotificationMessage("rejection", student.name, requestTypeLabel, reason)
            );
          }

          return {
            requests: s.requests.map((r) =>
              r.id === id ? { ...r, status: "rejected", rejectedBy: role, rejectionReason: reason } : r
            ),
          };
        }),
      removeRequest: (id) => set((s) => ({ requests: s.requests.filter((r) => r.id !== id) })),
    }),
    { 
      name: "wcc-portal",
      // Only persist user session, not all the data
      partialize: (state) => ({ user: state.user })
    }
  )
);

// Helper functions to find student/parent from store state
export const findStudent = (id: string): ReturnType<typeof useApp>["getState"]["students"][0] | undefined => {
  return useApp.getState().students.find((s) => s.id === id);
};

export const findParent = (id: string): ReturnType<typeof useApp>["getState"]["parents"][0] | undefined => {
  return useApp.getState().parents.find((p) => p.id === id);
};

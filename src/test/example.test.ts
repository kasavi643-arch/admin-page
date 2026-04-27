import { describe, it, expect } from "vitest";
import { REQUESTS, STAFF, STUDENTS, PARENTS } from "../data/mock";
import type { PermissionRequest, Role } from "../types/domain";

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
}

// Create a test store without persist middleware
const createTestStore = () => {
  let state: AppState = {
    user: null,
    requests: REQUESTS,
    students: STUDENTS,
    parents: PARENTS,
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
      
      state.user = demoUser;
      return true;
    },
    logout: () => { state.user = null; },
  };

  return {
    getState: () => state,
    setState: (newState: Partial<AppState>) => {
      state = { ...state, ...newState };
    }
  };
};

describe("role-based login functionality", () => {
  it("should login as parent", () => {
    const store = createTestStore();
    const success = store.getState().login("parent");
    expect(success).toBe(true);
    expect(store.getState().user?.role).toBe("parent");
    expect(store.getState().user?.name).toBe("Demo Parent");
  });

  it("should login as dean", () => {
    const store = createTestStore();
    const success = store.getState().login("dean");
    expect(success).toBe(true);
    expect(store.getState().user?.role).toBe("dean");
    expect(store.getState().user?.name).toBe("Dr. Lakshmi Rao");
  });

  it("should login as hod", () => {
    const store = createTestStore();
    const success = store.getState().login("hod");
    expect(success).toBe(true);
    expect(store.getState().user?.role).toBe("hod");
    expect(store.getState().user?.name).toBe("Dr. Saranya Raman");
  });

  it("should login as warden", () => {
    const store = createTestStore();
    const success = store.getState().login("warden");
    expect(success).toBe(true);
    expect(store.getState().user?.role).toBe("warden");
    expect(store.getState().user?.name).toBe("Prof. Meena Iyer");
  });
});

describe("example", () => {
  it("should pass", () => {
    expect(true).toBe(true);
  });
});

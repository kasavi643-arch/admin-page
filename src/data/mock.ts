import { useToast, toast } from "@/hooks/use-toast";
import type { Parent, PermissionRequest, Role, Student } from "@/types/domain";

export { useToast, toast };

export const PARENTS: Parent[] = [
  {
    id: "parent-1",
    name: "Anita Krishnan",
    email: "anita.krishnan@gmail.com",
    phone: "+91 98401 23456",
    childIds: ["student-1"],
  },
  {
    id: "parent-2",
    name: "Meera Subramanian",
    email: "meera.subramanian@gmail.com",
    phone: "+91 98405 67890",
    childIds: ["student-2"],
  },
];

export const STUDENTS: Student[] = [
  {
    id: "student-1",
    name: "Priya Krishnan",
    regNo: "WCC24-001",
    hostel: "Main Hostel",
    floor: "2",
    room: "208",
    shift: 1,
    department: "Physics",
    parentId: "parent-1",
    parentPhone: "9876543210",
    photo: "",
  },
  {
    id: "student-2",
    name: "Nisha Subramanian",
    regNo: "WCC24-002",
    hostel: "PG Hostel",
    floor: "1",
    room: "102",
    shift: 2,
    department: "Mathematics",
    parentId: "parent-2",
    parentPhone: "9876543211",
    photo: "",
  },
  {
    id: "student-3",
    name: "Divya Menon",
    regNo: "WCC24-003",
    hostel: "Coon Hostel",
    floor: "1",
    room: "105",
    shift: 1,
    department: "Chemistry",
    parentId: "parent-1",
    parentPhone: "9876543210",
    photo: "",
  },
  {
    id: "student-4",
    name: "Anjali Sharma",
    regNo: "WCC24-004",
    hostel: "Riverlands Hostel",
    floor: "2",
    room: "215",
    shift: 2,
    department: "English",
    parentId: "parent-2",
    parentPhone: "9876543211",
    photo: "",
  },
  {
    id: "student-5",
    name: "Isha Patel",
    regNo: "WCC24-005",
    hostel: "Garden Hostel",
    floor: "1",
    room: "112",
    shift: 1,
    department: "Biology",
    parentId: "parent-1",
    parentPhone: "9876543210",
    photo: "",
  },
  {
    id: "student-6",
    name: "Meher Kaur",
    regNo: "WCC24-006",
    hostel: "Holyoke Hostel - Wing 1",
    floor: "G",
    room: "G105",
    shift: 2,
    department: "Psychology",
    parentId: "parent-2",
    parentPhone: "9876543211",
    photo: "",
  },
];

export type StaffMember = {
  role: Role;
  name: string;
  email: string;
  phone?: string;
  department?: string;
};

export const STAFF: Record<string, StaffMember> = {
  dean: {
    role: "dean",
    name: "Dr. Lakshmi Rao",
    email: "dean.lakshmi@gmail.com",
  },
  hod_cs: {
    role: "hod",
    name: "Dr. Saranya Raman",
    email: "saranya.raman@gmail.com",
    department: "CS",
  },
  hod_it: {
    role: "hod",
    name: "Dr. Maya Krishnan",
    email: "maya.krishnan@gmail.com",
    department: "IT",
  },
  hod_phy: {
    role: "hod",
    name: "Dr. Vidya Menon",
    email: "vidya.menon@gmail.com",
    department: "Phy",
  },
  hod_math: {
    role: "hod",
    name: "Dr. Anjali Nair",
    email: "anjali.nair@gmail.com",
    department: "Math",
  },
  hod_chem: {
    role: "hod",
    name: "Dr. Meera Ramaswamy",
    email: "meera.ramaswamy@gmail.com",
    department: "Chem",
  },
  hod_bio: {
    role: "hod",
    name: "Dr. Lakshmi Iyer",
    email: "lakshmi.iyer@gmail.com",
    department: "Bio",
  },
  hod_eng: {
    role: "hod",
    name: "Dr. Priya Srinivasan",
    email: "priya.srinivasan@gmail.com",
    department: "Eng",
  },
  hod_hist: {
    role: "hod",
    name: "Dr. Sujatha Menon",
    email: "sujatha.menon@gmail.com",
    department: "Hist",
  },
  hod_eco: {
    role: "hod",
    name: "Dr. Kavitha Ramesh",
    email: "kavitha.ramesh@gmail.com",
    department: "Eco",
  },
  hod_comm: {
    role: "hod",
    name: "Dr. Rekha Nair",
    email: "rekha.nair@gmail.com",
    department: "Comm",
  },
  warden: {
    role: "warden",
    name: "Prof. Meena Iyer",
    email: "meena.iyer@gmail.com",
  },
  gatepass: {
    role: "gatepass",
    name: "Mr. Arun Kumar",
    email: "arun.kumar@gmail.com",
  },
  security: {
    role: "security",
    name: "Mr. Karthik Sharma",
    email: "karthik.sharma@gmail.com",
  },
  admin: {
    role: "admin",
    name: "Ms. Priya Nair",
    email: "priya.nair@gmail.com",
  },
};

export const REQUESTS: PermissionRequest[] = [
  {
    id: "req-1",
    studentId: "student-1",
    parentId: "parent-1",
    type: "day_out",
    medical: false,
    destination: "Phoenix Mall, Velachery",
    expectedLeave: new Date(Date.now() + 1000 * 60 * 60 * 4).toISOString(),
    expectedReturn: new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString(),
    status: "pending_dean",
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    permissionCount: 1,
    approvals: [],
  },
  {
    id: "req-2",
    studentId: "student-2",
    parentId: "parent-2",
    type: "special",
    medical: true,
    destination: "Apollo Hospital, Chennai",
    expectedLeave: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
    expectedReturn: new Date(Date.now() + 1000 * 60 * 60 * 28).toISOString(),
    status: "pending_hod",
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    permissionCount: 1,
    approvals: [],
  },
];
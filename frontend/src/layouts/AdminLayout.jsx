import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { AdminAccountsProvider } from "../context/AdminAccountsContext";
import { StaffLibraryProvider } from "../context/StaffLibraryContext";

const sections = [
  ["students", "Students", "♙"], ["librarians", "Librarians", "▤"],
  ["books", "Books", "▣"], ["transactions", "Transactions", "↔"],
  ["register", "Register Account", "+"],
];

export default function AdminLayout() {
  const { user } = useAuth();
  return <AdminAccountsProvider key={user.id}>
    <StaffLibraryProvider>
      <DashboardLayout title="Admin Dashboard" sections={sections} dashboardClass="bg-[#f5f8fc]"
        sidebarClass="bg-[#0b315b]"
        sidebarContent={<div className="mt-5 rounded-lg bg-white/10 p-3 text-sm">
          <strong>Administrator</strong><p className="mt-1 break-words text-xs">{user.name || user.institutionalId || "Library administration"}</p>
        </div>}
        footer={<footer className="mt-8 ml-0! flex flex-wrap gap-2 rounded-lg bg-white! p-3 text-sm text-slate-600!">
          <strong className="text-[#172b4d]">LibBrigade</strong>
          <span>University Library Management System · © 2026 LibBrigade</span>
        </footer>} />
    </StaffLibraryProvider>
  </AdminAccountsProvider>;
}

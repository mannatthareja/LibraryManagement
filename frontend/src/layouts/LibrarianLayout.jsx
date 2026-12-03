import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { StaffLibraryProvider } from "../context/StaffLibraryContext";
import DashboardLayout from "./DashboardLayout";

const sections = [
  ["books", "Books", "▣", false], ["issue", "Issue / Return", "↔", false, "return"],
  ["requests", "Book Requests", "↗"], ["transactions", "Transactions", "☷"],
  ["analytics", "Analytics", "▥"], ["books/new", "Add New Book", "+", true],
  ["activity", "Recent Activity", "◷"], ["library-info", "Library Info", "i"],
];

export default function LibrarianLayout() {
  const { user } = useAuth();
  const [sessionStart] = useState(() => sessionStorage.getItem("libbrigade_librarian_session") || new Date().toISOString());

  useEffect(() => {
    sessionStorage.setItem("libbrigade_librarian_session", sessionStart);
  }, [sessionStart]);

  return <StaffLibraryProvider key={user.id} includeRequests>
    <DashboardLayout title="Librarian Dashboard" sections={sections} dashboardClass="bg-[#f5f8fc]"
      sidebarClass="bg-linear-to-b from-[#0b3971] to-[#062650]"
      sidebarContent={<div className="mt-5 rounded-lg bg-white/10 p-3 text-sm">
        <strong>Librarian account</strong>
        <p className="mt-1 break-words text-xs">{user.name || user.institutionalId || "Librarian"}</p>
        <p className="mt-1 text-xs">Session started: {new Date(sessionStart).toLocaleString("en-IN")}</p>
      </div>}
      footer={<footer className="mt-8 ml-0! flex flex-wrap gap-2 rounded-lg bg-white! p-3 text-sm text-slate-600!">
        <strong className="text-[#102d57]">LibBrigade</strong>
        <span>University Library Management System · © 2026 LibBrigade</span>
      </footer>} />
  </StaffLibraryProvider>;
}

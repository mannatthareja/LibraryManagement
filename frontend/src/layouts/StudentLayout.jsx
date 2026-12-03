import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { StudentLibraryProvider } from "../context/StudentLibraryContext";
import { InterestProvider } from "../context/InterestContext";
import InterestDialog from "../components/student/InterestDialog";
import { WishlistProvider } from "../context/WishlistContext";
import StudentNotifications from "../components/student/StudentNotifications";
import { SearchBar } from "../components/student/StudentUI";
import { libraryHours } from "../pages/student/studentUtils";

const sections = [
  ["browse", "Browse Books", "▣"], ["my-books", "My Books", "▤"],
  ["my-requests", "My Book Requests", "↗"], ["wishlist", "Wishlist", "♡"],
  ["availability-alerts", "Availability Alerts", "♧"], ["history", "Borrowing History", "↶"],
  ["profile", "Profile", "♙"], ["support", "Help & Support", "?"],
];

function StudentSearch() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    navigate({ pathname: "/student/browse", search: params.toString() });
  }
  return <SearchBar value={search} onChange={setSearch} onSubmit={handleSearch}
    label="Search books, authors, ISBN or categories" />;
}

export default function StudentLayout() {
  const { user } = useAuth();
  const open = libraryHours();
  return <WishlistProvider key={user.id}>
    <StudentLibraryProvider>
      <InterestProvider studentId={user.id}>
        <DashboardLayout title="Student Dashboard" sections={sections}
          dashboardClass="bg-[#f4f7fb]" search={<StudentSearch />} headerActions={<StudentNotifications />}
          sidebarContent={<div className="mt-5 hidden rounded-lg bg-white/10 p-3 text-sm lg:block">
            <strong>{open ? "Library is Open" : "Library is Closed"}</strong>
            <p className="mt-1 text-xs text-slate-200">Mon–Sat · 8:00 AM–8:00 PM</p>
          </div>}
          footer={<footer className="mt-8 flex flex-wrap gap-2 rounded-lg bg-white! ml-0! p-3 text-sm text-slate-600!">
            <strong className="text-[#102d57]">LibBrigade</strong>
            <span>University Library Management System · © 2026 LibBrigade</span>
          </footer>} />
        <InterestDialog />
      </InterestProvider>
    </StudentLibraryProvider>
  </WishlistProvider>;
}

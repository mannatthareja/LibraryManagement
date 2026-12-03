import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useStaffLibrary } from "../../context/StaffLibraryContext";
import { borrowerName } from "../../components/librarian/LibrarianUI";
import { buttonClass, EmptyState, PageHeading, panelClass, primaryClass, RequestStatus, ResourceStatus, StatCard } from "../../components/student/StudentUI";
import { formatDate } from "../student/studentUtils";

function inventory(books) {
  const total = books.reduce((sum, book) => sum + (book.totalCopies || 0), 0);
  const available = books.reduce((sum, book) => sum + (book.availableCopies || 0), 0);
  return { total, available, issued: total - available };
}

function Bar({ label, value, total, color }) {
  return <div>
    <p className="mb-1 flex justify-between gap-2 text-sm"><span>{label}</span><strong>{value}</strong></p>
    <div className="h-2 overflow-hidden rounded-full bg-[#edf5ff]" aria-hidden="true">
      <div className={"h-full rounded-full " + color} style={{ width: (total > 0 ? value / total * 100 : 0) + "%" }} />
    </div>
  </div>;
}

function CirculationAnalytics() {
  const { catalog, transactions } = useStaffLibrary();
  const books = catalog.items;
  const totals = inventory(books || []);
  const categories = new Map();
  for (const book of books || []) {
    const category = book.category || "Other";
    categories.set(category, (categories.get(category) || 0) + (book.totalCopies || 0));
  }
  const loans = transactions.items;
  return <>
    <ResourceStatus resource={catalog} label="inventory analytics" />
    {books && (books.length ? <div className="grid gap-4 lg:grid-cols-2">
      <section className={panelClass}>
        <h2 className="mb-3 text-lg font-bold">Book Availability</h2>
        <p className="mb-3 text-sm text-slate-600">Physical copies in the current catalog</p>
        <div className="grid gap-3">
          <Bar label="Available copies" value={totals.available} total={totals.total} color="bg-[#5c88e8]" />
          <Bar label="Issued copies" value={totals.issued} total={totals.total} color="bg-[#e94d89]" />
        </div>
      </section>
      <section className={panelClass}>
        <h2 className="mb-3 text-lg font-bold">Books by Category</h2>
        <p className="mb-3 text-sm text-slate-600">Physical copies per category</p>
        <div className="grid gap-3">
          {[...categories].sort(([a], [b]) => a.localeCompare(b)).map(([category, copies]) =>
            <Bar label={category} value={copies} total={totals.total} color="bg-[#5c88e8]" key={category} />)}
        </div>
      </section>
    </div> : <EmptyState title="No catalog data available" />)}
    {loans && <section className={panelClass + " mt-4"}>
      <h2 className="mb-2 text-lg font-bold">Loan Status Summary</h2>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {["issued", "overdue", "returned"].map((status) => <div key={status} className="rounded-lg bg-[#edf5ff] p-3">
          <dt><RequestStatus status={status} /></dt>
          <dd className="mt-1 text-xl font-bold">{loans.filter((loan) => loan.status === status).length}</dd>
        </div>)}
      </dl>
    </section>}
  </>;
}

function ActivityList({ limit }) {
  const { transactions } = useStaffLibrary();
  const events = (transactions.items || []).map((loan) => ({
    loan, date: loan.returnDate || loan.issueDate,
  })).sort((a, b) => new Date(b.date) - new Date(a.date));
  return <>
    <ResourceStatus resource={transactions} label="circulation activity" />
    {transactions.items && (events.length ? <ul className="grid gap-2">
      {events.slice(0, limit).map(({ loan, date }) => <li key={loan.id}
        className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#dce5f0] p-3 text-sm">
        <div className="min-w-0 break-words">
          <strong>{loan.book?.title || "Book information unavailable"}</strong><p>{borrowerName(loan)}</p>
          <p className="text-xs text-slate-600">{loan.returnDate ? "Returned" : "Issued"} {formatDate(date)}</p>
        </div>
        <RequestStatus status={loan.status} />
      </li>)}
    </ul> : <EmptyState title="No circulation activity yet" />)}
  </>;
}

export default function LibrarianDashboard() {
  const { user } = useAuth();
  const { catalog, requests, transactions, refreshCirculation } = useStaffLibrary();
  const books = catalog.items;
  const loans = transactions.items;
  const totals = books ? inventory(books) : {};
  const cards = [
    ["▣", "bg-blue-100", "Total Book Titles", books?.length, "books"],
    ["📚", "bg-blue-100", "Total Physical Copies", totals.total, "books"],
    ["✓", "bg-green-100", "Available Copies", totals.available, "books"],
    ["↔", "bg-purple-100", "Issued Copies", totals.issued, "transactions"],
    ["!", "bg-red-100", "Overdue Loans", loans?.filter(({ status }) => status === "overdue").length, "transactions"],
    ["↗", "bg-amber-100", "Pending Requests", requests.items?.filter(({ status }) => status === "pending").length, "requests"],
    ["↶", "bg-green-100", "Returned Loans", loans?.filter(({ status }) => status === "returned").length, "transactions"],
  ];
  return <>
    <div className="mb-4 rounded-2xl border border-[#dce5f0] bg-linear-to-r from-[#edf5ff] to-[#f7faff] p-5 sm:p-7">
      <PageHeading title={user.name ? "Welcome back, " + user.name + "!" : "Welcome back!"}>
        Manage library operations and monitor circulation.
      </PageHeading>
      <div className="flex flex-wrap gap-2">
        <Link className={primaryClass} to="books/new">Add New Book</Link>
        <Link className={buttonClass} to="issue">Issue Book</Link>
        <Link className={buttonClass} to="return">Return Book</Link>
        <button className={buttonClass} disabled={catalog.loading || requests.loading || transactions.loading}
          onClick={() => { refreshCirculation(); requests.refresh(); }}>Refresh dashboard</button>
      </div>
    </div>
    <ResourceStatus resource={requests} label="requests" />
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(([icon, color, label, value, path]) => <StatCard key={label} icon={icon} color={color}
        label={label} value={value} to={"/librarian/" + path} />)}
    </div>
    <h2 className="mb-3 text-xl font-bold">Circulation Overview</h2>
    <CirculationAnalytics />
    <section className={panelClass + " mt-4"}>
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-bold">Recent Activity</h2>
        <Link to="activity" className="text-sm text-blue-800">View activity →</Link>
      </div>
      <p className="mb-3 text-sm text-slate-600">Derived from loan records.</p>
      <ActivityList limit={5} />
    </section>
  </>;
}

export function LibrarianAnalytics() {
  const { transactions } = useStaffLibrary();
  return <>
    <PageHeading title="Circulation Analytics">Current stock and loan summaries from library records.</PageHeading>
    <CirculationAnalytics />
    <ResourceStatus resource={transactions} label="loan analytics" />
  </>;
}

export function LibrarianActivity() {
  return <>
    <PageHeading title="Recent Activity">Circulation activity derived from transactions.</PageHeading>
    <ActivityList limit={10} />
  </>;
}

export function LibrarianInfo() {
  const { user } = useAuth();
  return <>
    <PageHeading title="Central Library">Library information for students and visitors.</PageHeading>
    <div className="grid gap-4 sm:grid-cols-2">
      <section className={panelClass}><h2 className="mb-2 font-bold">Contact & Location</h2>
        <p>Academic Block, Ground Floor</p>
        <p className="break-words"><a href="mailto:library@libbrigade.edu">library@libbrigade.edu</a></p>
        <p><a href="tel:+919876543210">+91 98765 43210</a></p>
      </section>
      <section className={panelClass}><h2 className="mb-2 font-bold">Opening Hours</h2>
        <p>Monday–Friday: 8:00 AM–8:00 PM</p><p>Saturday: 9:00 AM–4:00 PM</p><p>Sunday: Closed</p>
      </section>
      <section className={panelClass}><h2 className="mb-2 font-bold">Borrowing Rules</h2>
        <p>The default loan period is 14 days and the default late fee is ₹10 per day.</p>
        <p>Carry your student ID for every transaction.</p>
      </section>
      <section className={panelClass}><h2 className="mb-2 font-bold">Library Support</h2>
        <p>Librarian: {user.name || "Library team"}</p>
        <p>Ask the desk staff for help locating books, renewals, or account questions.</p>
      </section>
    </div>
  </>;
}

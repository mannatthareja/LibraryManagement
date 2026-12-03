import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAdminAccounts } from "../../context/AdminAccountsContext";
import { useStaffLibrary } from "../../context/StaffLibraryContext";
import { IssueBookPage } from "../librarian/LibrarianCirculation";
import { borrowerName, StaffTable } from "../../components/librarian/LibrarianUI";
import { buttonClass, EmptyState, PageHeading, panelClass, primaryClass, RequestStatus, ResourceStatus, StatCard } from "../../components/student/StudentUI";
import { currentLoans, formatDate, formatFine } from "../student/studentUtils";

export function AdminIssuePage() {
  const { students } = useAdminAccounts();
  return <IssueBookPage basePath="/admin" students={students} />;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { students, librarians } = useAdminAccounts();
  const { catalog, transactions, refreshCirculation } = useStaffLibrary();
  const books = catalog.items;
  const loans = transactions.items;
  const accounts = [
    ["Total Students", students.items?.length, "students"],
    ["Active Students", students.items?.filter(({ status }) => status === "active").length, "students"],
    ["Total Librarians", librarians.items?.length, "librarians"],
    ["Active Librarians", librarians.items?.filter(({ status }) => status === "active").length, "librarians"],
  ];
  const counts = [
    ["Total Book Titles", books?.length, "books"],
    ["Total Physical Copies", books?.reduce((sum, book) => sum + (book.totalCopies || 0), 0), "books"],
    ["Available Copies", books?.reduce((sum, book) => sum + (book.availableCopies || 0), 0), "books"],
    ["Active Loans", loans ? currentLoans(loans).length : null, "transactions"],
    ["Overdue Loans", loans?.filter(({ status }) => status === "overdue").length, "transactions"],
    ["Returned Loans", loans?.filter(({ status }) => status === "returned").length, "transactions"],
    ["Total Recorded Fines", loans ? formatFine(loans.reduce((sum, loan) => sum + (loan.fineAmount || 0), 0)) : null, "transactions"],
  ];
  const availableTitles = books?.filter(({ availableCopies }) => availableCopies > 0).length;
  const recent = (loans || []).slice().sort((a, b) => Date.parse(b.issueDate) - Date.parse(a.issueDate)).slice(0, 5);

  return <>
    <section className="mb-4 rounded-xl border border-[#dce5f0] bg-[#edf5ff] p-5 sm:p-7">
      <PageHeading title="Admin Dashboard">{user.name ? "Welcome, " + user.name + ". " : ""}Manage accounts, catalog records, and circulation.</PageHeading>
      <div className="flex flex-wrap gap-2">
        <Link className={primaryClass} to="register">Register Account</Link>
        <Link className={buttonClass} to="books/new">Add Book</Link>
        <Link className={buttonClass} to="issue">Issue Book</Link>
        <button className={buttonClass} disabled={students.loading || librarians.loading || catalog.loading || transactions.loading}
          onClick={() => { students.refresh(); librarians.refresh(); refreshCirculation(); }}>Refresh dashboard</button>
      </div>
    </section>

    <ResourceStatus label="students" resource={students} />
    <ResourceStatus label="librarians" resource={librarians} />
    <ResourceStatus label="catalog" resource={catalog} />
    <ResourceStatus label="transactions" resource={transactions} />
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
      {[...accounts, ...counts].map(([label, value, path]) => <StatCard key={label} icon={path === "books" ? "▣" : path === "transactions" ? "↔" : "♙"}
        color="bg-[#edf5ff]" label={label} value={value} to={"/admin/" + path} />)}
    </div>

    <section className={panelClass + " mb-4"}>
      <h2 className="mb-3 text-lg font-bold">Book Availability</h2>
      {books && (books.length ? <dl className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-green-50 p-3"><dt>Available titles</dt><dd className="font-bold">{availableTitles}</dd></div>
        <div className="rounded-lg bg-red-50 p-3"><dt>Unavailable titles</dt><dd className="font-bold">{books.length - availableTitles}</dd></div>
      </dl> : <EmptyState title="No catalog records" />)}
    </section>

    <section className={panelClass}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Recent Transactions</h2>
        <Link to="transactions" className={buttonClass}>View All</Link>
      </div>
      {loans && (recent.length ? <StaffTable label="Recent transactions" columns={["Student", "Book", "Issued", "Status", "Fine"]}>
        {recent.map((loan) => <tr key={loan.id}>
          <td>{borrowerName(loan)}</td><td>{loan.book?.title || "Book information unavailable"}</td>
          <td>{formatDate(loan.issueDate)}</td><td><RequestStatus status={loan.status} /></td><td>{formatFine(loan.fineAmount)}</td>
        </tr>)}
      </StaffTable> : <EmptyState title="No transactions yet" />)}
    </section>
  </>;
}

import { Link } from "react-router-dom";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { buttonClass, EmptyState, LoanCard, PageHeading, panelClass, RequestStatus, ResourceStatus, StatCard } from "../../components/student/StudentUI";
import { currentLoans, formatDate, formatFine, loanTotals } from "./studentUtils";

export function LoanStats({ items }) {
  const current = currentLoans(items || []);
  const totals = loanTotals(current);
  const cards = [
    ["📚", "bg-[#e8f1ff]", "Books Issued", current.length],
    ["◷", "bg-[#fff2df]", "Due Soon", totals.dueSoon],
    ["!", "bg-[#ffe8ec]", "Overdue", totals.overdue],
    ["₹", "bg-[#e7f6ed]", "Total Fine", formatFine(totals.fine)],
  ];
  return <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
    {cards.map(([icon, color, label, value]) => <StatCard key={label} icon={icon} color={color}
      label={label} value={items ? value : null} to="/student/my-books" />)}
  </div>;
}

export function MyBooksPage() {
  const { loans } = useStudentLibrary();
  const current = currentLoans(loans.items || []);
  return <>
    <PageHeading title="My Books">View your current loans, due dates, and any overdue fines.</PageHeading>
    <LoanStats items={loans.items} />
    <h2 className="mb-2 text-lg font-bold">Currently Issued</h2>
    <button className={buttonClass + " mb-3"} disabled={loans.loading} onClick={loans.refresh}>Refresh loans</button>
    <ResourceStatus resource={loans} label="loans" />
    {loans.items && (current.length ? <div className="grid gap-3">
      {current.map((loan) => <LoanCard key={loan.id} loan={loan} />)}
    </div> : <EmptyState title="No books currently issued" />)}
  </>;
}

export function BorrowingHistoryPage() {
  const { loans } = useStudentLibrary();
  return <>
    <PageHeading title="Borrowing History">Review your issued, overdue, and returned books.</PageHeading>
    <button className={buttonClass + " mb-3"} disabled={loans.loading} onClick={loans.refresh}>Refresh history</button>
    <ResourceStatus resource={loans} label="borrowing history" />
    {loans.items && (loans.items.length ? <div className="grid gap-3">
      {loans.items.map((loan) => <LoanCard key={loan.id} loan={loan} history />)}
    </div> : <EmptyState title="No borrowing activity yet" />)}
  </>;
}

export function MyRequestsPage() {
  const { requests } = useStudentLibrary();
  return <>
    <PageHeading title="My Book Requests">Track the requests you sent to the library.</PageHeading>
    <button className={buttonClass + " mb-3"} disabled={requests.loading} onClick={requests.refresh}>Refresh requests</button>
    <ResourceStatus resource={requests} label="book requests" />
    {requests.items && (requests.items.length ? <div className="grid gap-3">
      {requests.items.map((request) => <article className={panelClass + " flex flex-wrap items-start justify-between gap-2"} key={request.id}>
        <div className="min-w-0 break-words">
          {request.book ? <Link className="font-semibold text-[#165dab]" to={"/student/browse/" + request.book.id}>
            {request.book.title}
          </Link> : <strong>Book information unavailable</strong>}
          {request.book?.author && <p className="text-sm text-slate-600">{request.book.author}</p>}
          <p className="text-sm text-slate-600">Requested {formatDate(request.requestDate)}</p>
          {request.reviewedAt && <p className="text-sm text-slate-600">Reviewed {formatDate(request.reviewedAt)}</p>}
        </div>
        <RequestStatus status={request.status} />
      </article>)}
    </div> : <EmptyState title="No book requests yet">Request an available title from Browse Books.</EmptyState>)}
  </>;
}

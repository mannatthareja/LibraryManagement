import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { isBookId, issueBook, reviewRequest, returnBook } from "../../api/library";
import { useStaffLibrary } from "../../context/StaffLibraryContext";
import { ActionFeedback, borrowerName, CirculationLinks, ConfirmAction, Pagination, StaffTable, useMutation } from "../../components/librarian/LibrarianUI";
import { Availability } from "../../components/student/BookCard";
import { buttonClass, EmptyState, fieldClass, LoanCard, PageHeading, panelClass, primaryClass, RequestStatus, ResourceStatus, SearchBar } from "../../components/student/StudentUI";
import ErrorMessage from "../../components/ErrorMessage";
import { currentLoans, formatDate, formatFine } from "../student/studentUtils";

export function LibrarianRequests() {
  const { requests, refreshCirculation } = useStaffLibrary();
  const [status, setStatus] = useState("");
  const [decision, setDecision] = useState(null);
  const action = useMutation();
  const visible = (requests.items || []).filter((item) => !status || item.status === status);

  async function review() {
    const { request, approve } = decision;
    await action.run(async () => {
      try {
        await reviewRequest(request.id, approve);
        if (approve) refreshCirculation();
      } finally {
        requests.refresh();
      }
    }, approve ? "Request approved and loan issued." : "Request rejected.");
    setDecision(null);
  }

  return <>
    <PageHeading title="Book Requests">Review requests submitted by students.</PageHeading>
    <div className="mb-4 flex flex-wrap gap-2">
      <select aria-label="Request status" className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All Statuses</option><option value="pending">Pending</option>
        <option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select>
      <button className={buttonClass} disabled={requests.loading} onClick={requests.refresh}>Refresh requests</button>
    </div>
    <ActionFeedback action={action} />
    <ResourceStatus resource={requests} label="book requests" />
    {requests.items && (visible.length ? <div className="grid gap-3">
      {visible.map((request) => <article className={panelClass + " flex flex-wrap items-start justify-between gap-3"} key={request.id}>
        <div className="min-w-0 break-words">
          <h2 className="font-bold">{request.book?.title || "Book information unavailable"}</h2>
          <p className="text-sm">{borrowerName(request)}</p>
          <p className="text-sm text-slate-600">Requested {formatDate(request.requestDate)}</p>
          {request.reviewedAt && <p className="text-sm text-slate-600">Reviewed {formatDate(request.reviewedAt)}
            {request.reviewedBy?.name && " by " + request.reviewedBy.name}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RequestStatus status={request.status} />
          {request.status === "pending" && <>
            <button className={primaryClass} disabled={action.busy || requests.loading} onClick={() => setDecision({ request, approve: true })}>Approve</button>
            <button className={buttonClass} disabled={action.busy || requests.loading} onClick={() => setDecision({ request, approve: false })}>Reject</button>
          </>}
        </div>
      </article>)}
    </div> : <EmptyState title="No requests match this status" />)}
    {decision && <ConfirmAction title={decision.approve ? "Approve request?" : "Reject request?"}
      busy={action.busy} onCancel={() => setDecision(null)} onConfirm={review}>
      {decision.approve ? "Approval issues a loan and updates inventory." : "Rejection leaves inventory unchanged."}
      {" "}{decision.request.book?.title || "Requested book"} · {borrowerName(decision.request)}
    </ConfirmAction>}
  </>;
}

export function IssueBookPage({ basePath, students }) {
  const { catalog, refreshCirculation } = useStaffLibrary();
  const [studentId, setStudentId] = useState("");
  const [bookId, setBookId] = useState("");
  const [validation, setValidation] = useState("");
  const action = useMutation();
  const available = (catalog.items || []).filter((book) => book.availableCopies > 0)
    .sort((a, b) => a.title.localeCompare(b.title));
  const activeStudents = students?.items?.filter((student) => student.status === "active") || [];
  const selected = available.find((book) => book.id === bookId);

  function issue(event) {
    event.preventDefault();
    if (action.busy) return;
    if (!isBookId(studentId.trim()) || !selected || (students && !activeStudents.some(({ id }) => id === studentId))) {
      setValidation(students ? "Select an active student and an available book." : "Enter a valid 24-character student MongoDB ID and select an available book.");
      return;
    }
    setValidation("");
    action.run(async () => {
      const loan = await issueBook(selected.id, studentId.trim()).catch((error) => {
        if (error.status === 409 || error.status === 404) catalog.refresh();
        throw error;
      });
      refreshCirculation();
      setBookId("");
      setStudentId("");
      return loan;
    }, (loan) => "Book issued. Due " + formatDate(loan.dueDate) + ".");
  }

  return <>
    <PageHeading title="Issue Book">Issue an available book directly to an active student.</PageHeading>
    <CirculationLinks basePath={basePath} />
    <ResourceStatus label="catalog" resource={catalog} />
    {students && <ResourceStatus label="student accounts" resource={students} />}
    {students?.items && !activeStudents.length && <EmptyState title="No active student accounts" />}
    <ActionFeedback action={action} />
    {catalog.items && !available.length && <EmptyState title="No available books to issue" />}
    <form className={panelClass + " grid max-w-2xl gap-4"} onSubmit={issue} noValidate aria-busy={action.busy}>
      {students ? <label className="grid gap-1 text-sm font-semibold">Student
        <select className={fieldClass} value={activeStudents.some(({ id }) => id === studentId) ? studentId : ""}
          required disabled={action.busy || students.loading} onChange={(event) => { setStudentId(event.target.value); setValidation(""); }}>
          <option value="">Select an active student</option>
          {activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name} ({student.institutionalId})</option>)}
        </select>
      </label> : <label className="grid gap-1 text-sm font-semibold">Student MongoDB ID
        <input className={fieldClass} value={studentId} placeholder="24-character student ID" required
          disabled={action.busy} onChange={(event) => { setStudentId(event.target.value); setValidation(""); }} />
      </label>}
      <label className="grid gap-1 text-sm font-semibold">Book
        <select className={fieldClass} value={selected ? bookId : ""} required disabled={action.busy || catalog.loading}
          onChange={(event) => { setBookId(event.target.value); setValidation(""); }}>
          <option value="">Select an available book</option>
          {available.map((book) => <option key={book.id} value={book.id}>{book.title} · {book.availableCopies} available</option>)}
        </select>
      </label>
      {selected && <div><strong>{selected.title}</strong><p className="text-sm text-slate-600">{selected.author} · {selected.isbn}</p>
        <Availability copies={selected.availableCopies} /></div>}
      <ErrorMessage message={validation} />
      <button className={primaryClass + " justify-self-start"} disabled={action.busy || catalog.loading || !available.length || (students && (students.loading || !activeStudents.length))}>
        {action.busy ? "Issuing…" : "Issue Book"}
      </button>
    </form>
  </>;
}

export function ReturnBookPage({ basePath }) {
  const { transactions, refreshCirculation } = useStaffLibrary();
  const [params] = useSearchParams();
  const [loanId, setLoanId] = useState(() => params.get("loan") || "");
  const [confirm, setConfirm] = useState(false);
  const action = useMutation();
  const eligible = currentLoans(transactions.items || []);
  const selected = eligible.find((loan) => loan.id === loanId);

  async function finishReturn() {
    await action.run(async () => {
      const returned = await returnBook(selected.id).catch((error) => {
        if (error.status === 409 || error.status === 404) refreshCirculation();
        throw error;
      });
      refreshCirculation();
      setLoanId("");
      return returned;
    }, (loan) => "Book returned on " + formatDate(loan.returnDate) + ". Final fine: " + formatFine(loan.fineAmount) + ".");
    setConfirm(false);
  }

  return <>
    <PageHeading title="Return Book">Record the return of an active loan.</PageHeading>
    <CirculationLinks basePath={basePath} />
    <ResourceStatus label="active loans" resource={transactions} />
    <ActionFeedback action={action} />
    {transactions.items && (eligible.length ? <form className={panelClass + " grid max-w-2xl gap-4"}
      onSubmit={(event) => { event.preventDefault(); if (selected) setConfirm(true); }}>
      <label className="grid gap-1 text-sm font-semibold">Active transaction
        <select className={fieldClass} value={selected ? loanId : ""} required disabled={action.busy || transactions.loading}
          onChange={(event) => setLoanId(event.target.value)}>
          <option value="">Select an active loan</option>
          {eligible.map((loan) => <option key={loan.id} value={loan.id}>
            {(loan.book?.title || "Book unavailable") + " · " + borrowerName(loan) + " · Due " + formatDate(loan.dueDate)}
          </option>)}
        </select>
      </label>
      {selected && <><p className="text-sm">Borrower: {borrowerName(selected)}</p><LoanCard loan={selected} /></>}
      <button className={primaryClass + " justify-self-start"} disabled={!selected || action.busy || transactions.loading}>Return Book</button>
    </form> : <EmptyState title="No active loans to return" />)}
    {confirm && selected && <ConfirmAction title="Confirm book return" busy={action.busy}
      onCancel={() => setConfirm(false)} onConfirm={finishReturn}>
      Return “{selected.book?.title || "this book"}” for {borrowerName(selected)}? The server will calculate the final fine.
    </ConfirmAction>}
  </>;
}

export function LibrarianTransactions({ basePath }) {
  const { transactions } = useStaffLibrary();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const phrase = search.trim().toLowerCase();
  const filtered = (transactions.items || []).filter((loan) => (!status || loan.status === status) &&
    [borrowerName(loan), loan.book?.title, loan.book?.isbn, loan.id].some((value) => String(value || "").toLowerCase().includes(phrase)));
  filtered.sort((a, b) => sort === "due" ? new Date(a.dueDate) - new Date(b.dueDate)
    : (new Date(b.issueDate) - new Date(a.issueDate)) * (sort === "oldest" ? -1 : 1));
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  return <>
    <PageHeading title="Transaction History">Review circulation across student accounts.</PageHeading>
    {basePath && <CirculationLinks basePath={basePath} />}
    <div className={panelClass + " mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"}>
      <SearchBar value={search} label="Search student, book, ISBN or transaction ID" onChange={(value) => { setSearch(value); setPage(1); }} />
      <select aria-label="Transaction status" className={fieldClass} value={status}
        onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
        <option value="">All Statuses</option><option value="issued">Issued</option>
        <option value="overdue">Overdue</option><option value="returned">Returned</option>
      </select>
      <select aria-label="Sort transactions" className={fieldClass} value={sort}
        onChange={(event) => { setSort(event.target.value); setPage(1); }}>
        <option value="newest">Newest issue first</option><option value="oldest">Oldest issue first</option><option value="due">Earliest due date</option>
      </select>
      <button className={buttonClass} disabled={transactions.loading} onClick={transactions.refresh}>Refresh transactions</button>
    </div>
    <ResourceStatus resource={transactions} label="transactions" />
    {transactions.items && (filtered.length ? <StaffTable label="Transactions"
      columns={["Transaction ID", "Student", "Book", "Issued", "Due", "Returned", "Status", "Fine", ...(basePath ? ["Actions"] : [])]}>
      {filtered.slice((current - 1) * pageSize, current * pageSize).map((loan) => <tr key={loan.id}>
        <td className="font-mono text-xs">{loan.id}</td><td>{borrowerName(loan)}</td>
        <td>{loan.book?.title || "Book information unavailable"}</td>
        <td>{formatDate(loan.issueDate)}</td><td>{formatDate(loan.dueDate)}</td><td>{formatDate(loan.returnDate)}</td>
        <td><RequestStatus status={loan.status} /></td><td>{formatFine(loan.fineAmount)}</td>
        {basePath && <td>{loan.status !== "returned" && <Link className={buttonClass}
          to={basePath + "/return?loan=" + encodeURIComponent(loan.id)}>Return</Link>}</td>}
      </tr>)}
    </StaffTable> : <EmptyState title="No transactions found" />)}
    <Pagination page={current} pages={pages} setPage={setPage} />
  </>;
}

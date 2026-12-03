import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Loading from "../Loading";
import ErrorMessage from "../ErrorMessage";
import { getApiBookCoverFallbackUrl, getVerifiedApiBookCoverUrl } from "../../pages/student/bookCovers";
import { formatDate, formatFine } from "../../pages/student/studentUtils";

export const panelClass = "rounded-[14px] border border-[#dce5f0] bg-white p-4 sm:p-5";
export const fieldClass = "min-w-0 rounded-lg border border-[#d6e2ef] bg-white px-3 py-2 text-sm text-[#102d57]";
export const buttonClass = "inline-flex items-center justify-center rounded-lg border border-[#d6e2ef] bg-white px-3 py-2 text-sm font-semibold text-[#165dab] no-underline hover:bg-[#edf4ff] disabled:cursor-not-allowed disabled:opacity-50";
export const primaryClass = "inline-flex items-center justify-center rounded-lg border border-[#0e3e75] bg-[#0e3e75] px-3 py-2 text-sm font-semibold text-white no-underline hover:bg-[#082f61] disabled:cursor-not-allowed disabled:opacity-50";

export function PageHeading({ title, children }) {
  return <header className="mb-5">
    <h1 className="mb-1 text-2xl font-bold text-[#112f5b] sm:text-[34px]">{title}</h1>
    {children && <p className="text-sm text-slate-600 sm:text-base">{children}</p>}
  </header>;
}

export function EmptyState({ title, children }) {
  return <div className="rounded-lg border border-dashed border-[#d6e2ef] bg-[#f4f7fb] p-5 text-center">
    <strong>{title}</strong>
    {children && <p className="mt-1 text-sm text-slate-600">{children}</p>}
  </div>;
}

export function ResourceStatus({ resource, label }) {
  return <>
    {resource.loading && <Loading>Loading {label}…</Loading>}
    {resource.error && <div className="mb-3">
      <ErrorMessage message={resource.error} />
      {resource.refresh && <button className={buttonClass} onClick={resource.refresh}>Retry {label}</button>}
    </div>}
  </>;
}

export function SearchBar({ value, onChange, onSubmit, label = "Search books", buttonLabel = "Search" }) {
  const input = <input className={fieldClass + " w-full"} aria-label={label} placeholder={label}
    type="search" value={value} onChange={(event) => onChange(event.target.value)} />;
  return onSubmit ? <form role="search" className="flex w-full min-w-0 gap-2" onSubmit={onSubmit}>
    {input}<button className={primaryClass}>{buttonLabel}</button>
  </form> : input;
}

export function StatCard({ icon, color, label, value, to }) {
  return <Link to={to} className={panelClass + " flex min-w-0 items-center gap-3 text-current no-underline hover:shadow-md"}>
    <span aria-hidden="true" className={"grid size-10 shrink-0 place-items-center rounded-xl text-lg sm:size-12 " + color}>{icon}</span>
    <div className="min-w-0">
      <span className="block text-xs text-slate-600 sm:text-sm">{label}</span>
      <strong className="block break-words text-xl text-[#092f62] sm:text-2xl">{value ?? "—"}</strong>
    </div>
  </Link>;
}

export function RequestStatus({ status }) {
  const colors = {
    pending: "bg-amber-100 text-amber-900",
    approved: "bg-green-100 text-green-900",
    rejected: "bg-red-100 text-red-900",
    overdue: "bg-red-100 text-red-900",
    issued: "bg-blue-100 text-blue-900",
    returned: "bg-green-100 text-green-900",
  };
  return <span className={"inline-block rounded-full px-2 py-1 text-xs font-semibold capitalize " +
    (colors[status] || "bg-slate-100 text-slate-800")}>{status || "Unavailable"}</span>;
}

export function BookCover({ book, className }) {
  return <CoverImage key={JSON.stringify([book.id, book.coverImage, book.isbn, book.title, book.author, book.category])}
    book={book} className={className} />;
}

function CoverImage({ book, className }) {
  const fallback = getApiBookCoverFallbackUrl(book);
  const path = /^\/?assets\/images\/books\/[\w.-]+\.(?:jpg|jpeg|png|webp|svg)$/i.test(book.coverImage || "")
    ? "/" + book.coverImage.replace(/^\//, "") : null;
  const [source, setSource] = useState(path || fallback);
  const [lookup, setLookup] = useState(false);

  useEffect(() => {
    if (!lookup) return;
    let active = true;
    getVerifiedApiBookCoverUrl(book).then((url) => {
      if (active && url) setSource(url);
    });
    return () => { active = false; };
  }, [book, lookup]);

  return <img src={source} alt={"Cover of " + book.title} loading="lazy" className={className}
    onLoad={() => { if (!path && source === fallback) setLookup(true); }}
    onError={() => { if (source !== fallback) setSource(fallback); }} />;
}

export function LoanCard({ loan, history = false }) {
  return <article className={panelClass + " flex min-w-0 flex-wrap items-start gap-3"}>
    {loan.book && <BookCover book={loan.book} className="h-16 w-12 shrink-0 rounded bg-[#eef3f9] object-contain" />}
    <div className="min-w-0 flex-1">
      <h3 className="mb-1 break-words text-sm font-bold">
        {loan.book ? <Link className="text-[#165dab]" to={"/student/browse/" + loan.book.id}>{loan.book.title}</Link>
          : "Book information unavailable"}
      </h3>
      {loan.book?.author && <p className="text-sm text-slate-600">{loan.book.author}</p>}
      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        <div><dt className="font-semibold">Issued</dt><dd>{formatDate(loan.issueDate)}</dd></div>
        <div><dt className="font-semibold">Due</dt><dd>{formatDate(loan.dueDate)}</dd></div>
        {history && <div><dt className="font-semibold">Returned</dt><dd>{formatDate(loan.returnDate)}</dd></div>}
        <div><dt className="font-semibold">Fine</dt><dd>{formatFine(loan.fineAmount ?? loan.fine)}</dd></div>
      </dl>
    </div>
    <RequestStatus status={loan.status} />
  </article>;
}

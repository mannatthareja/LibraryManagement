import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchBook, isBookId } from "../../api/library";
import { Availability, BookActions, useBookActions } from "../../components/student/BookCard";
import { BookCover, buttonClass, EmptyState, PageHeading, panelClass, ResourceStatus } from "../../components/student/StudentUI";

export default function BookDetails() {
  const { bookId } = useParams();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const actionsFor = useBookActions();
  const validId = isBookId(bookId);

  useEffect(() => {
    if (!validId) return;
    const controller = new AbortController();
    fetchBook(bookId, controller.signal)
      .then((book) => {
        if (!controller.signal.aborted) setResult({ bookId, attempt, book });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ bookId, attempt, error });
      });
    return () => controller.abort();
  }, [bookId, validId, attempt]);

  const current = result?.bookId === bookId && result.attempt === attempt ? result : null;
  const book = current?.book;
  const error = current?.error;
  const actions = book ? actionsFor(book) : null;
  const fields = book ? [
    ["ISBN", book.isbn], ["Category", book.category], ["Publisher", book.publisher],
    ["Publication year", book.year], ["Shelf", book.shelf], ["Rack", book.rack], ["Floor", book.floor],
    ["Total copies", book.totalCopies], ["Available copies", book.availableCopies],
  ] : [];

  return <>
    <Link className={buttonClass + " mb-4"} to="/student/browse">← Back to Browse Books</Link>
    {!validId ? <EmptyState title="Invalid book ID">Choose a book from the catalog.</EmptyState> :
      error?.status === 404 ? <EmptyState title="Book not found">This title may have been removed from the catalog.</EmptyState> :
        <ResourceStatus label="book details" resource={{
          loading: !current, error: error?.message, refresh: () => setAttempt(attempt + 1),
        }} />}
    {book && <article className={panelClass + " grid gap-5 sm:grid-cols-[150px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]"}>
      <BookCover book={book} className="mx-auto h-64 w-full max-w-56 rounded-lg bg-[#eef3f9] object-contain sm:h-72" />
      <div className="min-w-0 break-words">
        <PageHeading title={book.title}>{book.author}</PageHeading>
        <Availability copies={book.availableCopies} />
        <dl className="my-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([label, value]) => <div key={label}>
            <dt className="text-xs font-semibold text-slate-600">{label}</dt>
            <dd>{value ?? "—"}</dd>
          </div>)}
        </dl>
        {book.description && <p className="mb-4 whitespace-pre-line text-sm text-slate-700">{book.description}</p>}
        <BookActions book={book} {...actions} onRequest={async (selected) => {
          if (await actions.onRequest(selected)) setAttempt((previous) => previous + 1);
        }} />
      </div>
    </article>}
  </>;
}

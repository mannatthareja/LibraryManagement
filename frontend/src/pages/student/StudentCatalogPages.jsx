import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { Availability, BookGrid } from "../../components/student/BookCard";
import { buttonClass, EmptyState, PageHeading, panelClass, ResourceStatus } from "../../components/student/StudentUI";

export function WishlistPage() {
  const { catalog } = useStudentLibrary();
  const { bookIds, removeBook } = useWishlist();
  const books = (catalog.items || []).filter((book) =>
    bookIds.includes(book.id) || (book.catalogId && bookIds.includes(String(book.catalogId))));
  const matched = new Set(books.flatMap((book) => [book.id, String(book.catalogId || "")]));
  const missing = bookIds.filter((id) => !matched.has(id));

  return <>
    <PageHeading title="Wishlist">Books saved for this account in this browser.</PageHeading>
    <ResourceStatus resource={catalog} label="saved book details" />
    {bookIds.length === 0 && <EmptyState title="Your wishlist is empty">Save a title from Browse Books to find it here.</EmptyState>}
    <BookGrid books={books} />
    {Boolean(catalog.items && missing.length) && <section className={panelClass + " mt-4"}>
      <h2 className="mb-2 text-base font-bold">Saved titles no longer in the catalog</h2>
      <ul className="grid gap-2">
        {missing.map((id) => <li key={id} className="flex flex-wrap items-center justify-between gap-2 break-all">
          <span>Saved book ID {id}</span>
          <button className={buttonClass} onClick={() => removeBook(id)}>Remove from Wishlist</button>
        </li>)}
      </ul>
    </section>}
  </>;
}

export function AvailabilityAlertsPage() {
  const { catalog } = useStudentLibrary();
  const unavailable = (catalog.items || []).filter((book) => !(book.availableCopies > 0));
  return <>
    <PageHeading title="Availability Alerts">Books with no available copies in the catalog. Refresh to check for changes.</PageHeading>
    <button className={buttonClass + " mb-3"} disabled={catalog.loading} onClick={catalog.refresh}>Refresh availability</button>
    <ResourceStatus resource={catalog} label="availability" />
    {catalog.items && (unavailable.length ? <div className="grid gap-3">
      {unavailable.map((book) => <article className={panelClass + " flex flex-wrap items-start justify-between gap-2"} key={book.id}>
        <div className="min-w-0 break-words">
          <Link className="font-semibold text-[#165dab]" to={"/student/browse/" + book.id}>{book.title}</Link>
          <p className="text-sm text-slate-600">{book.author} · {book.category}</p>
        </div>
        <Availability copies={book.availableCopies} />
      </article>)}
    </div> : <EmptyState title="There are no unavailable books in the catalog" />)}
  </>;
}

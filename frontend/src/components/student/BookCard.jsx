import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import ErrorMessage from "../ErrorMessage";
import { BookCover, buttonClass, primaryClass } from "./StudentUI";

export function Availability({ copies }) {
  const available = copies > 0;
  return <span className={"inline-block rounded-md px-2 py-1 text-xs font-semibold " +
    (available ? "bg-[#e8f7ee] text-[#14643a]" : "bg-[#ffecef] text-[#a72238]")}>
    {available ? copies + " available" : "Unavailable"}
  </span>;
}

export function BookActions({ book, saved, onWishlistChange, onRequest, pending, action }) {
  return <>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" className={primaryClass} disabled={action?.busy || pending || !(book.availableCopies > 0)}
        onClick={() => onRequest(book)}>
        {action?.busy ? "Requesting…" : pending ? "Request pending" : "Request Book"}
      </button>
      <button type="button" className={buttonClass} aria-pressed={saved} onClick={() => onWishlistChange(book)}>
        {saved ? "Remove from Wishlist" : "Add to Wishlist"}
      </button>
    </div>
    {action?.success && <p role="status" className="mt-2 text-sm text-green-800">{action.success}</p>}
    <ErrorMessage message={action?.error} />
  </>;
}

export function useBookActions() {
  const { hasBook, addBook, removeBook } = useWishlist();
  const { requestBook, requestActions, requests } = useStudentLibrary();

  return (book) => {
    const alias = book.catalogId && String(book.catalogId);
    const saved = Boolean(hasBook(book.id) || (alias && hasBook(alias)));
    return {
      saved,
      pending: requests.items?.some((item) => item.bookId === book.id && item.status === "pending"),
      action: requestActions[book.id],
      onRequest: requestBook,
      onWishlistChange() {
        if (saved) {
          removeBook(book.id);
          if (alias && alias !== book.id && hasBook(alias)) removeBook(alias);
        } else addBook(book.id);
      },
    };
  };
}

export function BookCard({ book, recommendationReason, ...actions }) {
  return <article className="min-w-0 rounded-[10px] border border-[#e0e7f0] bg-white p-3 hover:shadow-md">
    <Link to={"/student/browse/" + book.id} className="block">
      <BookCover book={book} className="h-48 w-full rounded-lg bg-[#eef3f9] object-contain" />
    </Link>
    <h3 className="mt-3 text-sm font-bold text-[#123e77]">
      <Link to={"/student/browse/" + book.id} className="text-inherit">{book.title}</Link>
    </h3>
    <p className="mt-1 break-words text-xs text-slate-600">{[book.author, book.category].filter(Boolean).join(" · ")}</p>
    {book.rating > 0 && <p className="mt-1 text-xs text-amber-800">★ {book.rating}</p>}
    <div className="mt-2"><Availability copies={book.availableCopies} /></div>
    {recommendationReason && <div className="mt-3">
      <p className="mb-2 break-words text-xs text-slate-600">{recommendationReason}</p>
      <Link to={"/student/browse/" + book.id} className={buttonClass} aria-label={"View Details for " + book.title}>View Details</Link>
    </div>}
    <BookActions book={book} {...actions} />
  </article>;
}

export function BookGrid({ books }) {
  const actionsFor = useBookActions();
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
    {books.map((book) => <BookCard key={book.id} book={book} {...actionsFor(book)} />)}
  </div>;
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { createBook, deleteBook, fetchBook, isBookId, updateBook } from "../../api/library";
import { useStaffLibrary } from "../../context/StaffLibraryContext";
import { useLibraryData } from "../../hooks/useLibraryData";
import BookForm from "../../components/librarian/BookForm";
import { ActionFeedback, ConfirmAction, Pagination, StaffTable, useMutation } from "../../components/librarian/LibrarianUI";
import { Availability } from "../../components/student/BookCard";
import { BookCover, buttonClass, EmptyState, fieldClass, PageHeading, panelClass, primaryClass, ResourceStatus, SearchBar } from "../../components/student/StudentUI";

const librarianBooks = "/librarian/books";
const pageSize = 12;

export function LibrarianBooks({ admin = false }) {
  const { catalog } = useStaffLibrary();
  const { state } = useLocation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("title");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const action = useMutation();
  const books = catalog.items || [];
  const categories = [...new Set(books.map((book) => book.category).filter(Boolean))].sort();
  const phrase = search.trim().toLowerCase();
  const filtered = books.filter((book) => {
    const fields = [book.title, book.author, book.isbn, book.publisher, book.category, book.catalogId];
    return fields.some((value) => String(value || "").toLowerCase().includes(phrase)) &&
      (!category || book.category === category) &&
      (!status || (status === "available" && book.availableCopies > 0) ||
        (status === "issued" && book.availableCopies < book.totalCopies) ||
        (status === "unavailable" && book.availableCopies === 0));
  });
  const numericSort = ["year", "rating", "popularity"].includes(sort);
  filtered.sort((a, b) => {
    const mainOrder = numericSort ? (b[sort] || 0) - (a[sort] || 0)
      : sort === "author" ? a.author.localeCompare(b.author)
      : sort === "reverse" ? b.title.localeCompare(a.title) : 0;
    return mainOrder || a.title.localeCompare(b.title);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);

  function changeFilter(setValue, value) {
    setValue(value);
    setPage(1);
  }

  async function confirmDelete() {
    await action.run(async () => {
      await deleteBook(selected.id);
      catalog.refresh();
    }, "Book deleted.");
    setSelected(null);
  }

  return <>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <PageHeading title="Book Management">Manage the library catalog and physical copies.</PageHeading>
      <Link to="new" className={primaryClass}>Add New Book</Link>
    </div>
    {state?.message && !action.message && <p role="status" className="mb-3 rounded-lg bg-green-50 p-3 text-green-900">{state.message}</p>}
    <ActionFeedback action={action} />
    <div className={panelClass + " mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"}>
      <SearchBar value={search} label="Search books by title, author, ISBN or publisher"
        onChange={(value) => changeFilter(setSearch, value)} />
      <select aria-label="Category" className={fieldClass} value={category} onChange={(event) => changeFilter(setCategory, event.target.value)}>
        <option value="">All Categories</option>{categories.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select aria-label="Availability" className={fieldClass} value={status} onChange={(event) => changeFilter(setStatus, event.target.value)}>
        <option value="">All Status</option><option value="available">Available</option>
        <option value="issued">Has issued copies</option><option value="unavailable">Unavailable</option>
      </select>
      <select aria-label="Sort books" className={fieldClass} value={sort} onChange={(event) => changeFilter(setSort, event.target.value)}>
        <option value="title">Title A–Z</option><option value="reverse">Title Z–A</option><option value="author">Author</option>
        {admin && <><option value="year">Newest year</option><option value="rating">Highest rating</option>
          <option value="popularity">Most popular</option></>}
      </select>
    </div>
    <ResourceStatus resource={catalog} label="books" />
    {catalog.items && <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600" role="status">{filtered.length} {filtered.length === 1 ? "title" : "titles"}</p>
        <button className={buttonClass} onClick={catalog.refresh} disabled={catalog.loading}>Refresh catalog</button>
      </div>
      {filtered.length ? <StaffTable label="Book catalog" columns={["Book", "ISBN", "Category", "Total copies", "Availability", "Actions"]}>
        {filtered.slice((current - 1) * pageSize, current * pageSize).map((book) => <tr key={book.id}>
          <td><div className="flex items-center gap-3">
            <BookCover book={book} className="h-14 w-10 shrink-0 rounded bg-[#eef3f9] object-contain" />
            <div className="w-44 break-words whitespace-normal"><strong>{book.title}</strong><p className="text-xs text-slate-600">{book.author}</p>
            {admin && book.catalogId && <p className="text-xs text-slate-600">{book.catalogId}</p>}</div>
          </div></td>
          <td>{book.isbn}</td><td>{book.category}</td><td>{book.totalCopies}</td>
          <td><Availability copies={book.availableCopies} /></td>
          <td><div className="flex gap-2">
            <Link className={buttonClass} to={book.id + "/edit"} aria-label={"Edit " + book.title}>Edit</Link>
            <button className={buttonClass} disabled={action.busy || catalog.loading} onClick={() => setSelected(book)}
              aria-label={"Delete " + book.title}>Delete</button>
          </div></td>
        </tr>)}
      </StaffTable> : <EmptyState title="No books found">Try a different search or filter.</EmptyState>}
      <Pagination page={current} pages={pages} setPage={setPage} />
    </>}
    {selected && <ConfirmAction title="Delete book?" busy={action.busy} onCancel={() => setSelected(null)} onConfirm={confirmDelete}>
      Delete “{selected.title}” from the catalog? Books with active loans cannot be deleted.
    </ConfirmAction>}
  </>;
}

function BookEditor({ book, booksPath }) {
  const { catalog } = useStaffLibrary();
  const action = useMutation();
  const navigate = useNavigate();
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function save(values) {
    await action.run(async () => {
      if (book) await updateBook(book.id, values);
      else await createBook(values);
      catalog.refresh();
      if (mounted.current) {
        navigate(booksPath, { replace: true, state: { message: book ? "Book updated." : "Book added." } });
      }
    });
  }

  return <>
    <PageHeading title={book ? "Edit Book" : "Add New Book"}>
      {book ? "Update the catalog record and its total copy count." : "Enter the catalog details and choose a cover."}
    </PageHeading>
    <ActionFeedback action={action} />
    <BookForm initialValues={book} onSubmit={save} mode={book ? "edit" : "add"} busy={action.busy}
      catalog={catalog.items} cancelTo={booksPath} includeCatalogId={booksPath !== librarianBooks} />
  </>;
}

export function AddBookPage({ booksPath = librarianBooks }) {
  return <BookEditor booksPath={booksPath} />;
}

function LoadedBookEditor({ bookId, booksPath }) {
  const loadBook = useCallback((signal) => fetchBook(bookId, signal), [bookId]);
  const resource = useLibraryData(loadBook);
  return <>
    {resource.items ? <BookEditor book={resource.items} booksPath={booksPath} /> :
      <><PageHeading title="Edit Book" /><ResourceStatus resource={resource} label="book" /></>}
  </>;
}

export function EditBookPage({ booksPath = librarianBooks }) {
  const { bookId } = useParams();
  return isBookId(bookId) ? <LoadedBookEditor key={bookId} bookId={bookId} booksPath={booksPath} />
    : <><PageHeading title="Edit Book" /><EmptyState title="Invalid book ID">Choose a title from the catalog.</EmptyState>
      <Link className={buttonClass + " mt-3"} to={booksPath}>Back to Books</Link></>;
}

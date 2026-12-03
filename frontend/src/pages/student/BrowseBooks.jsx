import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { BookGrid } from "../../components/student/BookCard";
import { buttonClass, EmptyState, fieldClass, PageHeading, panelClass, ResourceStatus, SearchBar } from "../../components/student/StudentUI";

const pageSize = 12;

export default function BrowseBooks() {
  const { catalog } = useStudentLibrary();
  const [params] = useSearchParams();
  const { key } = useLocation();
  const query = params.get("q") || "";
  const [search, setSearch] = useState(query);
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState("popular");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(query);
    setPage(1);
  }, [query, key]);

  const books = catalog.items || [];
  const categories = [...new Set(books.map((book) => book.category).filter(Boolean))].sort();
  const phrase = search.trim().toLowerCase();
  const results = books.filter((book) => {
    const searchable = [book.title, book.author, book.isbn, book.category, book.publisher];
    const status = book.availableCopies > 0 ? "available" : "unavailable";
    return (!phrase || searchable.some((field) => String(field || "").toLowerCase().includes(phrase))) &&
      (!category || category === book.category) &&
      (!availability || availability === status);
  });
  const compare = {
    title: (a, b) => a.title.localeCompare(b.title),
    rating: (a, b) => (b.rating || 0) - (a.rating || 0),
    popular: (a, b) => (b.popularity || 0) - (a.popularity || 0),
    availability: (a, b) => b.availableCopies - a.availableCopies,
  };
  results.sort((a, b) => compare[sort](a, b) || a.title.localeCompare(b.title));
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * pageSize;

  function updateFilter(setValue) {
    return (value) => {
      setValue(value);
      setPage(1);
    };
  }

  return <>
    <PageHeading title="Browse Books">Search the library catalog and check book availability.</PageHeading>
    <div className={panelClass + " mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"}>
      <SearchBar value={search} onChange={updateFilter(setSearch)} label="Search title, author, ISBN or category" />
      <select className={fieldClass} aria-label="Category" value={category}
        onChange={(event) => updateFilter(setCategory)(event.target.value)}>
        <option value="">All Categories</option>
        {categories.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select className={fieldClass} aria-label="Availability" value={availability}
        onChange={(event) => updateFilter(setAvailability)(event.target.value)}>
        <option value="">All Availability</option>
        <option value="available">Available</option>
        <option value="unavailable">Unavailable</option>
      </select>
      <select className={fieldClass} aria-label="Sort books" value={sort}
        onChange={(event) => updateFilter(setSort)(event.target.value)}>
        <option value="popular">Most Popular</option>
        <option value="rating">Highest Rated</option>
        <option value="title">Title A-Z</option>
        <option value="availability">Availability</option>
      </select>
    </div>
    <ResourceStatus resource={catalog} label="catalog" />
    {catalog.items && <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600" role="status">{results.length} {results.length === 1 ? "book" : "books"}</p>
        <button className={buttonClass} disabled={catalog.loading} onClick={catalog.refresh}>Refresh catalog</button>
      </div>
      {results.length ? <BookGrid books={results.slice(start, start + pageSize)} /> :
        <EmptyState title="No books found">Try another search or filter.</EmptyState>}
      {pages > 1 && <nav className="mt-5 flex flex-wrap items-center justify-center gap-3" aria-label="Catalog pages">
        <button className={buttonClass} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
        <span className="text-sm">Page {currentPage} of {pages}</span>
        <button className={buttonClass} disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button>
      </nav>}
    </>}
  </>;
}

import { useInterests } from "../../context/InterestContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { useWishlist } from "../../context/WishlistContext";
import { recommendBooks } from "../../pages/student/recommendations";
import { BookCard, useBookActions } from "./BookCard";
import { buttonClass, EmptyState, panelClass, ResourceStatus } from "./StudentUI";

const sourceLabels = {
  history: "your borrowing history",
  wishlist: "your wishlist",
  approved: "an approved request",
  pending: "a pending request",
};

function recommendationReasons({ interest, matchedSources }) {
  const reasons = [];
  if (interest) reasons.push("Matches your interest in " + interest + ".");
  if (matchedSources.size) {
    reasons.push("Shares a category or author with books from " +
      [...matchedSources].map((source) => sourceLabels[source]).join(", ") + ".");
  }
  return reasons.length ? reasons.join(" ") : "Available in the catalog.";
}

export default function RecommendedBooks() {
  const { interests, editInterests } = useInterests();
  const { catalog, loans, requests } = useStudentLibrary();
  const { bookIds } = useWishlist();
  const actionsFor = useBookActions();
  const ready = catalog.items && loans.items && requests.items;
  const result = ready && recommendBooks({
    books: catalog.items, interests, loans: loans.items, wishlistIds: bookIds, requests: requests.items,
  });

  return <section className={panelClass + " mb-5"} aria-labelledby="recommendations-title">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-lg font-bold" id="recommendations-title">Recommended for You</h2>
        <p className="text-sm text-slate-600">Discover books using your reading interests and library activity.</p>
      </div>
      <button type="button" className={buttonClass} onClick={editInterests}>Edit Interests</button>
    </div>
    {interests.length > 0 && <ul aria-label="Selected interests" className="mb-4 flex flex-wrap gap-2">
      {interests.map((interest) => <li key={interest} className="max-w-full break-words rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
        {interest}
      </li>)}
    </ul>}
    <ResourceStatus resource={catalog} label="the catalog" />
    {!catalog.items || catalog.items.length > 0 ? <>
      <ResourceStatus resource={loans} label="borrowing history" />
      <ResourceStatus resource={requests} label="book requests" />
    </> : null}
    {catalog.items?.length === 0 && <EmptyState title="No catalog books available" />}
    {result && catalog.items.length > 0 && <>
      {result.mode === "unmatched" && <p className="mb-2 text-sm text-slate-600">
        No eligible catalog books match your selected interests right now.
      </p>}
      <h3 className="mb-3 font-semibold">
        {result.mode === "interests" ? "Based on your interests" : result.mode === "activity" ?
          "Based on your reading activity" : "General recommendations"}
      </h3>
      {result.items.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {result.items.map((entry) => <BookCard key={entry.id} book={entry.book}
          recommendationReason={result.mode === "general" || result.mode === "unmatched" ? "Available in the catalog." : recommendationReasons(entry)} {...actionsFor(entry.book)} />)}
      </div> : <EmptyState title="No available recommendations right now">Try Browse Books to see the full catalog.</EmptyState>}
    </>}
  </section>;
}

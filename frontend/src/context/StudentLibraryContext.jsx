import { createContext, useContext, useEffect, useRef, useState } from "react";
import { fetchBooks, fetchRequests, fetchTransactions, submitRequest } from "../api/library";
import { useLibraryData } from "../hooks/useLibraryData";

const StudentLibraryContext = createContext(null);

export function StudentLibraryProvider({ children }) {
  const catalog = useLibraryData(fetchBooks);
  const loans = useLibraryData(fetchTransactions);
  const requests = useLibraryData(fetchRequests);
  const [requestActions, setRequestActions] = useState({});
  const inFlight = useRef(new Map());

  useEffect(() => {
    const submissions = inFlight.current;
    return () => {
      submissions.forEach((controller) => controller.abort());
      submissions.clear();
    };
  }, []);

  function updateAction(bookId, state) {
    setRequestActions((previous) => ({ ...previous, [bookId]: state }));
  }

  async function requestBook(book) {
    if (inFlight.current.has(book.id) || !(book.availableCopies > 0)) return;
    if (requests.items?.some((item) => item.bookId === book.id && item.status === "pending")) return;

    const controller = new AbortController();
    inFlight.current.set(book.id, controller);
    updateAction(book.id, { busy: true });
    try {
      const item = await submitRequest(book.id, controller.signal);
      if (controller.signal.aborted) return;
      requests.setItems((existing) => [
        { ...item, book },
        ...(existing || []).filter((record) => record.id !== item.id),
      ]);
      updateAction(book.id, { success: "Request submitted for librarian review." });
      requests.refresh();
    } catch (error) {
      if (controller.signal.aborted) return;
      const duplicate = error.status === 409 && /unique|duplicate|pending/i.test(error.message);
      updateAction(book.id, { error: duplicate ? "You already have a pending request for this book." : error.message });
      if (duplicate) requests.refresh();
      else if (error.status === 409 || error.status === 404) {
        catalog.refresh();
        return true;
      }
    } finally {
      inFlight.current.delete(book.id);
    }
  }

  return (
    <StudentLibraryContext.Provider value={{ catalog, loans, requests, requestActions, requestBook }}>
      {children}
    </StudentLibraryContext.Provider>
  );
}

export function useStudentLibrary() {
  return useContext(StudentLibraryContext);
}

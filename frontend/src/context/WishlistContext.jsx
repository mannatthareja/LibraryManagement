import { createContext, useContext } from "react";
import { useAuth } from "./AuthContext";
import useLocalRecords, { recordsForStudent } from "../hooks/useLocalRecords";
import { wishlist } from "../data/studentLocalData";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const studentId = user.id;
  const [records, updateRecords] = useLocalRecords("libbrigade_wishlist", wishlist);
  const bookIds = [...new Set(recordsForStudent(records, studentId)
    .flatMap((record) => Array.isArray(record.bookIds) ? record.bookIds.map(String) : []))];

  function addBook(bookId) {
    updateRecords((saved) => {
      const ownRecords = recordsForStudent(saved, studentId);
      if (ownRecords.some((record) => Array.isArray(record.bookIds) &&
          record.bookIds.some((id) => String(id) === bookId))) return saved;
      const first = ownRecords[0];
      if (!first) return [...saved, { userId: studentId, bookIds: [bookId] }];
      return saved.map((record) => record === first
        ? { ...record, bookIds: [...(Array.isArray(record.bookIds) ? record.bookIds : []), bookId] }
        : record);
    });
  }

  function removeBook(bookId) {
    updateRecords((saved) => {
      const ownRecords = recordsForStudent(saved, studentId);
      return saved.map((record) => ownRecords.includes(record) && Array.isArray(record.bookIds)
        ? { ...record, bookIds: record.bookIds.filter((id) => String(id) !== bookId) }
        : record);
    });
  }

  function hasBook(bookId) {
    return bookIds.includes(bookId);
  }

  return (
    <WishlistContext.Provider value={{ bookIds, addBook, removeBook, hasBook }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}

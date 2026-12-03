import { createContext, useContext } from "react";
import { fetchBooks, fetchRequests, fetchTransactions } from "../api/library";
import { useLibraryData } from "../hooks/useLibraryData";

const StaffLibraryContext = createContext(null);

export function StaffLibraryProvider({ children, includeRequests = false }) {
  const catalog = useLibraryData(fetchBooks);
  const requests = useLibraryData(fetchRequests, includeRequests);
  const transactions = useLibraryData(fetchTransactions);

  function refreshCirculation() {
    catalog.refresh();
    transactions.refresh();
  }

  return <StaffLibraryContext.Provider value={{ catalog, requests, transactions, refreshCirculation }}>
    {children}
  </StaffLibraryContext.Provider>;
}

export function useStaffLibrary() {
  return useContext(StaffLibraryContext);
}

import { createContext, useContext } from "react";
import { fetchLibrarians, fetchStudents } from "../api/accounts";
import { useLibraryData } from "../hooks/useLibraryData";

const AdminAccountsContext = createContext(null);

export function AdminAccountsProvider({ children }) {
  const students = useLibraryData(fetchStudents);
  const librarians = useLibraryData(fetchLibrarians);

  return <AdminAccountsContext.Provider value={{ students, librarians }}>{children}</AdminAccountsContext.Provider>;
}

export function useAdminAccounts() {
  return useContext(AdminAccountsContext);
}

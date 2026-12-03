import { Navigate, Route, Routes } from "react-router-dom";
import RequireRole from "./components/RequireRole";
import PublicLayout from "./layouts/PublicLayout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentLayout from "./layouts/StudentLayout";
import BrowseBooks from "./pages/student/BrowseBooks";
import BookDetails from "./pages/student/BookDetails";
import { AvailabilityAlertsPage, WishlistPage } from "./pages/student/StudentCatalogPages";
import { BorrowingHistoryPage, MyBooksPage, MyRequestsPage } from "./pages/student/StudentLoanPages";
import { StudentProfilePage, StudentSupportPage } from "./pages/student/StudentAccountPages";
import LibrarianLayout from "./layouts/LibrarianLayout";
import LibrarianDashboard, { LibrarianActivity, LibrarianAnalytics, LibrarianInfo } from "./pages/librarian/LibrarianDashboard";
import { AddBookPage, EditBookPage, LibrarianBooks } from "./pages/librarian/LibrarianBooks";
import { IssueBookPage, LibrarianRequests, LibrarianTransactions, ReturnBookPage } from "./pages/librarian/LibrarianCirculation";
import AdminDashboard, { AdminIssuePage } from "./pages/admin/AdminDashboard";
import AdminLayout from "./layouts/AdminLayout";
import { AdminAccounts, EditAccountPage, RegisterAccountPage } from "./pages/admin/AdminAccounts";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="login" element={<LoginPage />} />
      <Route element={<RequireRole role="student" />}>
        <Route path="student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="browse" element={<BrowseBooks />} />
          <Route path="browse/:bookId" element={<BookDetails />} />
          <Route path="my-books" element={<MyBooksPage />} />
          <Route path="my-requests" element={<MyRequestsPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="availability-alerts" element={<AvailabilityAlertsPage />} />
          <Route path="alerts" element={<Navigate to="../availability-alerts" replace />} />
          <Route path="history" element={<BorrowingHistoryPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="support" element={<StudentSupportPage />} />
        </Route>
      </Route>
      <Route element={<RequireRole role="librarian" />}>
        <Route path="librarian" element={<LibrarianLayout />}>
          <Route index element={<LibrarianDashboard />} />
          <Route path="books" element={<LibrarianBooks />} />
          <Route path="books/new" element={<AddBookPage />} />
          <Route path="books/:bookId/edit" element={<EditBookPage />} />
          <Route path="requests" element={<LibrarianRequests />} />
          <Route path="issue" element={<IssueBookPage />} />
          <Route path="return" element={<ReturnBookPage />} />
          <Route path="transactions" element={<LibrarianTransactions />} />
          <Route path="activity" element={<LibrarianActivity />} />
          <Route path="analytics" element={<LibrarianAnalytics />} />
          <Route path="library-info" element={<LibrarianInfo />} />
          <Route path="add-book" element={<Navigate to="../books/new" replace />} />
          <Route path="book-requests" element={<Navigate to="../requests" replace />} />
          <Route path="issue-return" element={<Navigate to="../issue" replace />} />
        </Route>
      </Route>
      <Route element={<RequireRole role="admin" />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<AdminAccounts key="students" role="student" />} />
          <Route path="students/:userId/edit" element={<EditAccountPage role="student" />} />
          <Route path="librarians" element={<AdminAccounts key="librarians" role="librarian" />} />
          <Route path="librarians/:userId/edit" element={<EditAccountPage role="librarian" />} />
          <Route path="register" element={<RegisterAccountPage />} />
          <Route path="books" element={<LibrarianBooks admin />} />
          <Route path="books/new" element={<AddBookPage booksPath="/admin/books" />} />
          <Route path="books/:bookId/edit" element={<EditBookPage booksPath="/admin/books" />} />
          <Route path="transactions" element={<LibrarianTransactions basePath="/admin" />} />
          <Route path="issue" element={<AdminIssuePage />} />
          <Route path="return" element={<ReturnBookPage basePath="/admin" />} />
        </Route>
      </Route>
    </Routes>
  );
}

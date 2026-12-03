import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { useWishlist } from "../../context/WishlistContext";
import { activities } from "../../data/studentLocalData";
import useLocalRecords, { recordsForStudent } from "../../hooks/useLocalRecords";
import RecommendedBooks from "../../components/student/RecommendedBooks";
import LibBot from "../../components/student/LibBot";
import { EmptyState, LoanCard, PageHeading, panelClass, ResourceStatus, StatCard } from "../../components/student/StudentUI";
import { LoanStats } from "./StudentLoanPages";
import { currentLoans, formatDate } from "./studentUtils";

export default function StudentDashboard() {
  const { user } = useAuth();
  const { loans, requests } = useStudentLibrary();
  const { bookIds } = useWishlist();
  const [savedActivity] = useLocalRecords("libbrigade_activity", activities);
  const current = currentLoans(loans.items || []);
  const browserActivity = recordsForStudent(savedActivity, user.id)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5);
  const recent = [
    ...(loans.items || []).flatMap((loan) => {
      const title = loan.book?.title || "Book information unavailable";
      return [
        { id: loan.id + "-issue", title, action: "Issued", date: loan.issueDate },
        ...(loan.returnDate ? [{ id: loan.id + "-return", title, action: "Returned", date: loan.returnDate }] : []),
      ];
    }),
    ...(requests.items || []).map((request) => ({
      id: request.id, title: request.book?.title || "Book information unavailable",
      action: "Request " + request.status, date: request.reviewedAt || request.requestDate,
    })),
  ].filter(({ date }) => date).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  return <>
    <PageHeading title={"Hello " + (user.name?.split(" ")[0] || "Student") + "! 👋"}>
      Here’s your library overview.
    </PageHeading>
    <LoanStats items={loans.items} />
    <div className="mb-4 grid grid-cols-2 gap-3">
      <StatCard icon="↗" color="bg-[#e8f1ff]" label="Pending Requests"
        value={requests.items?.filter(({ status }) => status === "pending").length} to="/student/my-requests" />
      <StatCard icon="♡" color="bg-[#ffe8ec]" label="Wishlist" value={bookIds.length} to="/student/wishlist" />
    </div>
    <div className="mb-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className={panelClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">My Current Books</h2>
          <Link className="text-sm font-semibold text-[#165dab]" to="/student/my-books">View All →</Link>
        </div>
        <ResourceStatus resource={loans} label="current loans" />
        {loans.items && (current.length ? <div className="grid gap-2">
          {current.slice(0, 4).map((loan) => <LoanCard key={loan.id} loan={loan} />)}
        </div> : <EmptyState title="No books currently issued" />)}
      </section>
      <LibBot loanItems={loans.items} />
    </div>
    <RecommendedBooks />
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={panelClass}>
        <h2 className="mb-3 text-lg font-bold">Recent Library Activity</h2>
        <ResourceStatus resource={requests} label="requests" />
        {recent.length ? <ul className="grid gap-2">
          {recent.map((item) => <li className="break-words text-sm" key={item.id}>
            <strong className="capitalize">{item.action}</strong> · {item.title} · {formatDate(item.date)}
          </li>)}
        </ul> : loans.items && requests.items && <EmptyState title="No recent library activity" />}
      </section>
      <section className={panelClass}>
        <h2 className="mb-2 text-lg font-bold">Activity Saved in This Browser</h2>
        {browserActivity.length ? <ul className="grid gap-2">
          {browserActivity.map((item, index) => <li className="break-words text-sm" key={item.id || index}>
            {item.action || "Library activity"} · {formatDate(item.timestamp)}
          </li>)}
        </ul> : <EmptyState title="No browser-local activity for this account" />}
      </section>
    </div>
  </>;
}

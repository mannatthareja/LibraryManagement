import { useInterests } from "../../context/InterestContext";
import { useAuth } from "../../context/AuthContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import LibBot from "../../components/student/LibBot";
import { buttonClass, PageHeading, panelClass } from "../../components/student/StudentUI";
import { formatDate, libraryHours } from "./studentUtils";

export function StudentProfilePage() {
  const { user } = useAuth();
  const { editInterests } = useInterests();
  const fields = [
    ["Institutional ID", user.institutionalId || user.studentId],
    ["Email", user.email], ["Department", user.department], ["Semester", user.semester],
    ["Phone", user.phone],
    ["Member Since", user.joinedDate || user.memberSince ? formatDate(user.joinedDate || user.memberSince) : null],
  ];
  return <>
    <PageHeading title="My Profile">View the details available for your library account.</PageHeading>
    <section className={panelClass + " max-w-3xl"}>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-[#e8f1ff] text-xl font-bold" aria-hidden="true">
          {(user.name || "S")[0].toUpperCase()}
        </span>
        <div className="min-w-0 break-words">
          <h2 className="text-lg font-bold">{user.name || "Student"}</h2><p className="text-sm text-slate-600">Student account</p>
        </div>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {fields.map(([label, value]) => <div className="min-w-0 break-words rounded-lg bg-[#edf4ff] p-3" key={label}>
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="text-sm text-slate-600">{value || "Unavailable from your account profile"}</dd>
        </div>)}
      </dl>
      <button type="button" className={buttonClass + " mt-4"} onClick={editInterests}>Edit Interests</button>
    </section>
  </>;
}

export function StudentSupportPage() {
  const { loans } = useStudentLibrary();
  return <>
    <PageHeading title="Help & Support">Get help with library services, books, and borrowing.</PageHeading>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <LibBot loanItems={loans.items} />
      <div className="grid gap-4">
        <section className={panelClass}>
          <h2 className="mb-2 text-lg font-bold">◷ Library Timings</h2>
          <p>Monday to Saturday: 8:00 AM to 8:00 PM</p>
          <p>Sunday: Closed</p>
          <p className="mt-2 text-sm text-[#165dab]">{libraryHours() ? "Open during regular hours" : "Closed during regular hours"}</p>
        </section>
        <section className={panelClass}>
          <h2 className="mb-2 text-lg font-bold">☎ Contact Library</h2>
          <p>Central Library, University Campus</p>
          <p className="mt-1">Contact the university library administration or visit the help desk for further assistance.</p>
        </section>
      </div>
    </div>
  </>;
}

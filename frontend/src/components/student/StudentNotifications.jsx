import { useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { notifications } from "../../data/studentLocalData";
import useLocalRecords, { recordsForStudent } from "../../hooks/useLocalRecords";
import { formatDate } from "../../pages/student/studentUtils";
import { buttonClass, EmptyState } from "./StudentUI";

export default function StudentNotifications() {
  const { user } = useAuth();
  const [records, updateRecords] = useLocalRecords("libbrigade_notifications", notifications);
  const [openedUnread, setOpenedUnread] = useState([]);
  const dialog = useRef(null);
  const own = recordsForStudent(records, user.id)
    .sort((a, b) => new Date(b.date || b.timestamp) - new Date(a.date || a.timestamp));
  const count = own.filter((item) => !item.read).length;

  function openNotifications() {
    setOpenedUnread(own.filter((item) => !item.read).map((item) => item.id));
    if (count) updateRecords((saved) => {
      const ownRecords = recordsForStudent(saved, user.id);
      return saved.map((item) => ownRecords.includes(item) && !item.read ? { ...item, read: true } : item);
    });
    dialog.current.showModal();
  }

  return <>
    <button type="button" className={buttonClass} onClick={openNotifications}>
      <span aria-hidden="true">🔔</span>&nbsp; Notifications <span className="ml-1 rounded-full bg-[#e8f1ff] px-2">{count}</span>
      <span className="sr-only"> unread</span>
    </button>
    <dialog ref={dialog} aria-labelledby="student-notifications-title"
      className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-[14px] border border-[#d6e2ef] bg-white p-5 text-[#102d57] backdrop:bg-[#082f61]/50">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="student-notifications-title" className="text-xl font-bold">Notifications</h2>
        <form method="dialog"><button className={buttonClass}>Close</button></form>
      </div>
      <p className="mb-3 text-sm text-slate-600">Notifications saved for this account in this browser.</p>
      {!own.length && <EmptyState title="No notifications yet" />}
      <div className="grid gap-2">
        {own.map((item, index) => <article key={item.id || (item.date || item.timestamp) + "-" + index}
          className={"rounded-lg border border-[#d6e2ef] p-3 " + (openedUnread.includes(item.id) ? "bg-[#edf4ff]" : "bg-white")}>
          <h3 className="font-semibold">{item.title || "Library Update"}</h3>
          <p className="break-words text-sm">{item.message}</p>
          <p className="text-xs text-slate-600">{formatDate(item.date || item.timestamp)}</p>
        </article>)}
      </div>
    </dialog>
  </>;
}

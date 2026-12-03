import { NavLink } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import ErrorMessage from "../ErrorMessage";
import { buttonClass, primaryClass } from "../student/StudentUI";

export function useMutation() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function run(action, success) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await action();
      setMessage(typeof success === "function" ? success(result) : success);
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, error, message, run };
}

export function ActionFeedback({ action }) {
  return <>
    <ErrorMessage message={action.error} />
    {action.message && <p role="status" className="my-3 rounded-lg bg-green-50 p-3 text-sm text-green-900">{action.message}</p>}
  </>;
}

export function ConfirmAction({ title, children, busy, onCancel, onConfirm }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} aria-labelledby="librarian-confirm-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}
    className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-5 text-[#102d57] backdrop:bg-[#062650]/55">
    <h2 className="mb-2 text-xl font-bold" id="librarian-confirm-title">{title}</h2>
    <p className="mb-4 break-words text-sm text-slate-700">{children}</p>
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={buttonClass} disabled={busy} onClick={onCancel} autoFocus>Cancel</button>
      <button type="button" className={primaryClass} disabled={busy} onClick={onConfirm}>{busy ? "Working…" : "Confirm"}</button>
    </div>
  </dialog>;
}

export function StaffTable({ columns, children, label }) {
  return <div className="overflow-x-auto rounded-xl border border-[#dce5f0] bg-white" tabIndex={0} role="region" aria-label={label}>
    <table className="w-full min-w-max border-collapse text-left text-sm">
      <thead className="bg-[#edf5ff] text-[#123e77]">
        <tr>{columns.map((column) => <th className="px-3 py-3" scope="col" key={column}>{column}</th>)}</tr>
      </thead>
      <tbody className="[&_td]:border-t [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-3">{children}</tbody>
    </table>
  </div>;
}

export function Pagination({ page, pages, setPage }) {
  if (pages <= 1) return null;
  return <nav className="mt-4 flex flex-wrap items-center justify-center gap-3" aria-label="Result pages">
    <button className={buttonClass} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span className="text-sm">Page {page} of {pages}</span>
    <button className={buttonClass} disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
  </nav>;
}

export function borrowerName(record) {
  const { user } = record;
  if (user?.name && user.institutionalId) return user.name + " (" + user.institutionalId + ")";
  return user?.name || user?.institutionalId || (typeof user === "string" ? user : "Student information unavailable");
}

export function CirculationLinks({ basePath = "/librarian" }) {
  return <nav className="mb-4 flex flex-wrap gap-2" aria-label="Circulation actions">
    <CirculationLink to={basePath + "/issue"}>Issue Book</CirculationLink>
    <CirculationLink to={basePath + "/return"}>Return Book</CirculationLink>
  </nav>;
}

function CirculationLink({ to, children }) {
  return <NavLink to={to} className={({ isActive }) => isActive ? primaryClass : buttonClass}>{children}</NavLink>;
}

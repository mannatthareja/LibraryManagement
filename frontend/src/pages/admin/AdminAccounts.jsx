import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAccount, registerAccount, updateAccount } from "../../api/accounts";
import { isBookId } from "../../api/library";
import { useAdminAccounts } from "../../context/AdminAccountsContext";
import AccountForm, { accountFields } from "../../components/admin/AccountForm";
import { ActionFeedback, ConfirmAction, Pagination, StaffTable, useMutation } from "../../components/librarian/LibrarianUI";
import { buttonClass, EmptyState, fieldClass, PageHeading, panelClass, primaryClass, ResourceStatus, SearchBar } from "../../components/student/StudentUI";
import { formatDate } from "../student/studentUtils";

function listPath(role) {
  return role === "student" ? "/admin/students" : "/admin/librarians";
}

export function AdminAccounts({ role }) {
  const { students, librarians } = useAdminAccounts();
  const { state } = useLocation();
  const resource = role === "student" ? students : librarians;
  const plural = role === "student" ? "Students" : "Librarians";
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const action = useMutation();
  const phrase = search.trim().toLowerCase();
  const visible = (resource.items || []).filter((account) => (!status || account.status === status) &&
    [account.name, account.institutionalId, account.email, account.department, account.phone]
      .some((value) => String(value || "").toLowerCase().includes(phrase)));
  visible.sort((a, b) => (sort === "semester" ? (a.semester ?? 9) - (b.semester ?? 9)
    : sort === "joined" ? (Date.parse(a.joinedDate) || 0) - (Date.parse(b.joinedDate) || 0) : 0) ||
    a.name.localeCompare(b.name));
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages);

  async function confirmDelete() {
    await action.run(async () => {
      await deleteAccount(role, selected.id);
      resource.refresh();
    }, "Account deleted.");
    setSelected(null);
  }

  return <>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <PageHeading title={plural}>Manage institution-issued {role} accounts.</PageHeading>
      <Link className={primaryClass} to={"/admin/register?role=" + role}>Add {role === "student" ? "Student" : "Librarian"}</Link>
    </div>
    {state?.message && !action.message && <p role="status" className="mb-3 rounded-lg bg-green-50 p-3 text-green-900">{state.message}</p>}
    <ActionFeedback action={action} />
    <div className={panelClass + " mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"}>
      <SearchBar label={"Search " + plural.toLowerCase()} value={search} onChange={(value) => { setSearch(value); setPage(1); }} />
      <select className={fieldClass} aria-label="Account status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
        <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
      </select>
      <select className={fieldClass} aria-label="Sort accounts" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
        <option value="name">Name A–Z</option>
        {role === "student" && <option value="semester">Semester</option>}
        <option value="joined">Earliest joined</option>
      </select>
      <button className={buttonClass} onClick={resource.refresh} disabled={resource.loading}>Refresh {plural.toLowerCase()}</button>
    </div>
    <ResourceStatus resource={resource} label={plural.toLowerCase()} />
    {resource.items && (visible.length ? <StaffTable label={plural} columns={[
      "Institutional ID", "Name", "Email", "Department", ...(role === "student" ? ["Semester"] : []),
      "Phone", "Status", "Joined", "Actions",
    ]}>
      {visible.slice((current - 1) * pageSize, current * pageSize).map((account) => <tr key={account.id}>
        <td>{account.institutionalId}</td><td>{account.name}</td><td>{account.email}</td><td>{account.department || "—"}</td>
        {role === "student" && <td>{account.semester ?? "—"}</td>}
        <td>{account.phone || "—"}</td>
        <td><span className={"rounded-full px-2 py-1 text-xs font-semibold capitalize " +
          (account.status === "active" ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-800")}>{account.status}</span></td>
        <td>{formatDate(account.joinedDate)}</td>
        <td><div className="flex gap-2">
          <Link className={buttonClass} to={account.id + "/edit"} aria-label={"Edit " + account.name}>Edit</Link>
          <button className={buttonClass} type="button" aria-label={"Delete " + account.name}
            disabled={action.busy || resource.loading} onClick={() => setSelected(account)}>Delete</button>
        </div></td>
      </tr>)}
    </StaffTable> : <EmptyState title={"No " + plural.toLowerCase() + " found"} />)}
    <Pagination page={current} pages={pages} setPage={setPage} />
    {selected && <ConfirmAction title="Delete account?" busy={action.busy} onCancel={() => setSelected(null)} onConfirm={confirmDelete}>
      Delete {selected.name} ({selected.institutionalId})? The server blocks deletion when an account has transaction history.
    </ConfirmAction>}
  </>;
}

function AccountEditor({ account, role, resource }) {
  const action = useMutation();
  const navigate = useNavigate();
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function save(values) {
    action.run(async () => {
      await updateAccount(role, account.id, values);
      resource.refresh();
      if (mounted.current) navigate(listPath(role), { replace: true, state: { message: "Account updated." } });
    });
  }

  return <>
    <PageHeading title={role === "student" ? "Edit Student" : "Edit Librarian"}>Update the account profile.</PageHeading>
    <ActionFeedback action={action} />
    <AccountForm initialValues={account} role={role} mode="edit" onSubmit={save} busy={action.busy}
      editableFields={accountFields} cancelTo={listPath(role)} />
  </>;
}

export function EditAccountPage({ role }) {
  const { userId } = useParams();
  const { students, librarians } = useAdminAccounts();
  const resource = role === "student" ? students : librarians;
  const account = resource.items?.find(({ id }) => id === userId.toLowerCase());
  if (account) return <AccountEditor key={account.id} account={account} role={role} resource={resource} />;
  return <>
    <PageHeading title={role === "student" ? "Edit Student" : "Edit Librarian"} />
    {isBookId(userId) ? <ResourceStatus resource={resource} label="account" /> : <EmptyState title="Invalid account ID" />}
    {isBookId(userId) && !resource.loading && !resource.error && <EmptyState title="Account not found" />}
    <Link className={buttonClass + " mt-3"} to={listPath(role)}>Back to accounts</Link>
  </>;
}

export function RegisterAccountPage() {
  const { key, search } = useLocation();
  const initialRole = new URLSearchParams(search).get("role") === "librarian" ? "librarian" : "student";
  return <RegistrationForm key={key} initialRole={initialRole} />;
}

function RegistrationForm({ initialRole }) {
  const { students, librarians } = useAdminAccounts();
  const [role, setRole] = useState(initialRole);
  const [result, setResult] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const action = useMutation();

  useEffect(() => {
    function clearRestoredResult(event) {
      if (event.persisted) setResult(null);
    }
    window.addEventListener("pageshow", clearRestoredResult);
    return () => window.removeEventListener("pageshow", clearRestoredResult);
  }, []);

  function register(values) {
    action.run(async () => {
      const created = await registerAccount(role, values);
      (role === "student" ? students : librarians).refresh();
      setResult(created);
    });
  }

  if (dismissed) return <Navigate to={listPath(role)} replace state={{ message: "Account registered." }} />;
  return <>
    <PageHeading title="Register Account">Create an institution-managed student or librarian account.</PageHeading>
    <ActionFeedback action={action} />
    {result ? <section className={panelClass + " max-w-2xl"} aria-labelledby="registration-result">
      <h2 id="registration-result" className="mb-2 text-lg font-bold" role="status">Account registered</h2>
      <p className="mb-2 break-words">{result.item.name} · {result.item.institutionalId}</p>
      <p className="mb-3 text-sm text-slate-600">Share this temporary password privately with the account holder. It is only shown on this screen.</p>
      <p className="mb-4"><strong>Temporary password</strong>
        <code className="mt-1 block break-all rounded-lg bg-[#edf5ff] p-3">{result.temporaryPassword}</code>
      </p>
      <button className={primaryClass} type="button" onClick={() => { setResult(null); setDismissed(true); }}>Dismiss and return to accounts</button>
    </section> : <AccountForm role={role} onRoleChange={setRole} mode="register" onSubmit={register} busy={action.busy}
      editableFields={accountFields} cancelTo={listPath(role)} />}
  </>;
}

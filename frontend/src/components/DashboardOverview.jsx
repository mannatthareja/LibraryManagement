import { useAuth } from "../context/AuthContext";

export default function DashboardOverview({ title }) {
  const { user } = useAuth();
  const fields = [
    ["Name", user.name],
    ["Institutional ID", user.institutionalId],
    ["Email", user.email],
    ["Role", user.role],
  ];

  return (
    <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <h1 className="mb-2 text-2xl font-bold">{title}</h1>
      <p className="mb-5 text-slate-600">{user.name ? "Welcome, " + user.name + "." : "You are signed in."}</p>
      <dl className="grid gap-4 sm:grid-cols-2">
        {fields.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="rounded-lg bg-[#edf4ff] p-4">
            <dt className="text-sm font-semibold text-slate-600">{label}</dt>
            <dd className="m-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

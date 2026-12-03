export default function Loading({ children = "Verifying your session…" }) {
  return <p role="status" className="p-5 text-slate-600">{children}</p>;
}

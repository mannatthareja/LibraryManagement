import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="mb-3 text-3xl font-bold">Page not found</h1>
      <Link to="/" className="text-blue-700 underline">Return to the library home page</Link>
    </main>
  );
}

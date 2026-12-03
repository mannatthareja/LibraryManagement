import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ErrorMessage from "../ErrorMessage";
import { BookCover, buttonClass, fieldClass, panelClass, primaryClass } from "../student/StudentUI";
import { lookupISBN, normalizeISBN } from "../../pages/librarian/isbnLookup";

const textFields = [
  ["title", "Title", 300, true], ["author", "Author", 200, true],
  ["category", "Category", 100, true], ["publisher", "Publisher", 200],
  ["rack", "Rack", 100], ["shelf", "Shelf", 50],
];
const numberFields = [
  ["totalCopies", "Total copies", Number.MAX_SAFE_INTEGER, true],
  ["year", "Publication year", 9999], ["floor", "Floor", 100],
  ["rating", "Rating", 5, false, 0.1], ["popularity", "Popularity"],
];
const categories = ["Programming", "Web Development", "Artificial Intelligence", "Machine Learning",
  "Data Structures & Algorithms", "Database", "Computer Networks", "Operating Systems"];
const coverFiles = [
  "ai-modern-approach.jpg", "cleancode.jpg", "clrs.jpg", "computer-networks.jpg",
  "cover-placeholder.svg", "database.jpg", "deep-learning.jpg", "dsa.jpg", "eloquent-js.jpg",
  "hands-on-ml.jpg", "javascript-good-parts.jpg", "os.jpg", "python-crash-course.jpg",
];
const catalogField = ["catalogId", "Catalog ID", 100];
const fields = [catalogField, ...textFields, ...numberFields, ["isbn"], ["description"]];

function formValues(book) {
  return Object.fromEntries(fields.map(([key]) => [key, String(book?.[key] ?? (key === "totalCopies" ? 1 : ""))]));
}

export default function BookForm({ initialValues, onSubmit, mode, busy, catalog, cancelTo, includeCatalogId = false }) {
  const [values, setValues] = useState(() => formValues(initialValues));
  const [cover, setCover] = useState("");
  const [errors, setErrors] = useState({});
  const [lookup, setLookup] = useState({});
  const lookupRequest = useRef(null);

  useEffect(() => () => lookupRequest.current?.abort(), []);

  function setField(key, value) {
    if (key === "isbn") {
      lookupRequest.current?.abort();
      lookupRequest.current = null;
      setLookup({});
    }
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  async function findISBN() {
    if (lookupRequest.current) return;
    const controller = new AbortController();
    lookupRequest.current = controller;
    setLookup({ busy: true });
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
      const result = await lookupISBN(values.isbn, catalog || [], initialValues?.id, signal);
      if (controller.signal.aborted) return;
      if (result.existing) {
        setLookup({ error: "This ISBN is already in the library catalog.", existing: result.existing });
        return;
      }
      setValues((current) => {
        const suggestions = Object.entries(result.fields).filter(([key]) => !current[key]);
        return { ...current, ...Object.fromEntries(suggestions) };
      });
      setLookup({ message: Object.keys(result.fields).length
        ? "Review the retrieved metadata before saving." + (result.partial ? " Some author details were unavailable." : "")
        : "Open Library found an edition with no usable metadata. Enter the details manually." });
    } catch (error) {
      if (!controller.signal.aborted) setLookup({ error: error.name === "TimeoutError" || error instanceof TypeError
        ? "Unable to reach Open Library. Try again or enter the details manually." : error.message });
    } finally {
      if (lookupRequest.current === controller) lookupRequest.current = null;
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy || lookup.busy) return;
    const validation = {};
    const payload = {};
    if (includeCatalogId && initialValues?.catalogId && !values.catalogId.trim()) validation.catalogId = "Enter a catalog ID or keep the current one.";
    const editableText = includeCatalogId ? [catalogField, ...textFields] : textFields;
    for (const [key, label, max, required] of [...editableText, ["isbn", "ISBN", 20, true], ["description", "Description", 5000]]) {
      const value = values[key].trim();
      if (required && !value) validation[key] = label + " is required.";
      else if (value.length > max) validation[key] = label + " must be at most " + max + " characters.";
      if (mode === "edit" ? values[key] !== String(initialValues[key] ?? "") : value) {
        payload[key] = key === "isbn" ? value.toUpperCase() : value;
      }
    }
    for (const [key, label, max, required, step] of numberFields) {
      const raw = values[key].trim();
      const value = Number(raw);
      if ((required && !raw) || (raw && (!Number.isFinite(value) || value < 0 || value > (max ?? Infinity) ||
        (!step && key !== "popularity" && !Number.isSafeInteger(value))))) {
        validation[key] = "Enter a valid " + label.toLowerCase() + ".";
      }
      if (mode === "edit" ? raw !== String(initialValues[key] ?? (key === "totalCopies" ? 1 : "")) : raw) {
        payload[key] = raw ? value : null;
      }
    }
    const isbn = normalizeISBN(values.isbn);
    if (isbn && catalog?.some((book) => book.id !== initialValues?.id && normalizeISBN(book.isbn || "") === isbn)) {
      validation.isbn = "This ISBN is already in the library catalog.";
    }
    if (cover) payload.coverImage = cover === "clear" ? null : cover;
    if (mode === "edit" && !Object.keys(payload).length && !Object.keys(validation).length) validation.form = "Make a change before saving.";
    setErrors(validation);
    if (!Object.keys(validation).length) onSubmit(payload);
  }

  function input(key, label, max, required, type = "text", step) {
    return <label key={key} className="grid content-start gap-1 text-sm font-semibold">
      {label}{required ? " *" : ""}
      <input className={fieldClass} type={type} value={values[key]} required={required}
        maxLength={type === "text" ? max : undefined} min={type === "number" ? 0 : undefined}
        max={type === "number" ? max : undefined} step={step} list={key === "category" ? "staff-book-categories" : undefined}
        aria-invalid={Boolean(errors[key])} onChange={(event) => setField(key, event.target.value)} />
      {errors[key] && <span role="alert" className="text-red-800">{errors[key]}</span>}
    </label>;
  }

  return <form onSubmit={handleSubmit} noValidate aria-busy={busy} className={panelClass + " max-w-5xl"}>
    <fieldset disabled={busy} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
      {includeCatalogId && input(...catalogField)}
      {textFields.map(([key, label, max, required]) => input(key, label, max, required))}
      <datalist id="staff-book-categories">
        {[...new Set([...categories, ...(catalog || []).map((book) => book.category).filter(Boolean)])].sort()
          .map((category) => <option key={category} value={category} />)}
      </datalist>
      <div className="grid gap-2">
        {input("isbn", "ISBN", 20, true)}
        <button type="button" className={buttonClass + " justify-self-start"} onClick={findISBN} disabled={lookup.busy}>
          {lookup.busy ? "Looking up ISBN…" : "Look up ISBN"}
        </button>
        <ErrorMessage message={lookup.error} />
        {lookup.existing && <Link className="text-sm text-blue-800" to={cancelTo + "/" + lookup.existing.id + "/edit"}>
          Edit existing title: {lookup.existing.title}
        </Link>}
        {lookup.message && <p role="status" className="text-sm text-slate-600">{lookup.message}</p>}
      </div>
      {numberFields.map(([key, label, max, required, step]) => input(key, label, max, required, "number", step ?? (key === "popularity" ? "any" : 1)))}
      <label className="grid content-start gap-1 text-sm font-semibold">
        Book cover
        <select className={fieldClass} value={cover} onChange={(event) => setCover(event.target.value)}>
          <option value="">{mode === "edit" ? "Keep current cover" : "Automatic title match"}</option>
          <option value="clear">Use fallback cover</option>
          {coverFiles.map((file) => <option key={file} value={"assets/images/books/" + file}>{file}</option>)}
        </select>
      </label>
      {(cover && cover !== "clear" || !cover && initialValues?.coverImage) && <BookCover className="h-24 w-20 rounded bg-slate-100 object-contain"
        book={{ ...initialValues, title: values.title || "Selected book", coverImage: cover || initialValues.coverImage }} />}
      <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
        Description
        <textarea className={fieldClass} maxLength={5000} rows={4} value={values.description}
          onChange={(event) => setField("description", event.target.value)} />
        {errors.description && <span role="alert" className="text-red-800">{errors.description}</span>}
      </label>
    </fieldset>
    <p className="mt-4 text-xs text-slate-600">Available copies are managed by the library system.</p>
    <ErrorMessage message={errors.form} />
    <div className="mt-4 flex flex-wrap gap-2">
      <button className={primaryClass} disabled={busy || lookup.busy}>{busy ? "Saving…" : mode === "edit" ? "Save Changes" : "Add Book"}</button>
      {busy ? <span className={buttonClass} aria-disabled="true">Cancel</span> : <Link className={buttonClass} to={cancelTo}>Cancel</Link>}
    </div>
  </form>;
}

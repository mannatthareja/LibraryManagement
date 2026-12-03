import { useState } from "react";
import { Link } from "react-router-dom";
import ErrorMessage from "../ErrorMessage";
import { buttonClass, fieldClass, panelClass, primaryClass } from "../student/StudentUI";

export const accountFields = ["institutionalId", "name", "email", "department", "semester", "phone", "status"];

const fields = [
  { key: "institutionalId", label: "Institutional ID", max: 100 },
  { key: "name", label: "Full name", max: 200 },
  { key: "email", label: "Email", max: 100, type: "email" },
  { key: "department", label: "Department", max: 100 },
  { key: "semester", label: "Semester", type: "number" },
  { key: "phone", label: "Phone number", max: 10, type: "tel", optional: true },
  { key: "status", label: "Account status" },
];

export default function AccountForm({ initialValues, role, onRoleChange, mode, onSubmit, busy, editableFields, cancelTo }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(({ key }) =>
    [key, String(initialValues?.[key] ?? (key === "status" ? "active" : ""))])));
  const [errors, setErrors] = useState({});
  const editing = mode === "edit";
  const visible = fields.filter(({ key }) => editableFields.includes(key) && (key !== "semester" || role === "student"));

  function change(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const payload = {};
    const nextErrors = {};
    for (const { key, label, max, optional } of visible) {
      const value = values[key].trim();
      const original = String(initialValues?.[key] ?? (key === "status" ? "active" : "")).trim();
      if (editing && value === original) continue;
      if (!value && !optional) nextErrors[key] = label + " is required.";
      else if (max && value.length > max) nextErrors[key] = label + " is too long.";
      else if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) nextErrors[key] = "Enter a valid email address.";
      else if (key === "semester" && !/^[1-8]$/.test(value)) nextErrors[key] = "Semester must be a whole number from 1 to 8.";
      else if (key === "phone" && (value || editing) && !/^\d{10}$/.test(value)) nextErrors[key] = "Enter exactly 10 digits. Saved phone numbers cannot be cleared through this form.";
      if (value) payload[key] = key === "semester" ? Number(value) : value;
    }
    if (editing && !Object.keys(payload).length && !Object.keys(nextErrors).length) nextErrors.form = "Make a change before saving.";
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onSubmit(payload);
  }

  return <form className={panelClass + " max-w-4xl"} onSubmit={handleSubmit} noValidate aria-busy={busy} autoComplete="off">
    <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2" disabled={busy}>
      {editing ? <p className="text-sm sm:col-span-2">Account role: <strong className="capitalize">{role}</strong></p> :
        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Account role
          <select className={fieldClass + " max-w-xs"} value={role} onChange={(event) => {
            setErrors({});
            onRoleChange(event.target.value);
          }}>
            <option value="student">Student</option><option value="librarian">Librarian</option>
          </select>
        </label>}
      {visible.map(({ key, label, type, max, optional }) => <label className="grid content-start gap-1 text-sm font-semibold" key={key}>
        {label}{optional ? " (optional)" : ""}
        {key === "status" ? <select className={fieldClass} value={values[key]} onChange={(event) => change(key, event.target.value)}>
          <option value="active">Active</option><option value="inactive">Inactive</option>
        </select> : <input className={fieldClass} name={key} value={values[key]} type={type || "text"}
          maxLength={max} required={!optional} min={key === "semester" ? 1 : undefined}
          max={key === "semester" ? 8 : undefined} inputMode={key === "phone" ? "numeric" : undefined}
          onChange={(event) => change(key, event.target.value)}
          aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? key + "-error" : undefined} />}
        {errors[key] && <span id={key + "-error"} role="alert" className="text-red-800">{errors[key]}</span>}
      </label>)}
    </fieldset>
    <ErrorMessage message={errors.form} />
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="submit" className={primaryClass} disabled={busy}>
        {busy ? "Saving…" : editing ? "Save Changes" : "Register Account"}
      </button>
      {!busy && <Link to={cancelTo} className={buttonClass}>Cancel</Link>}
    </div>
  </form>;
}

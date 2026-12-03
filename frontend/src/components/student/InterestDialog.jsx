import { useEffect, useRef, useState } from "react";
import { useInterests } from "../../context/InterestContext";
import { useStudentLibrary } from "../../context/StudentLibraryContext";
import { interestOptions } from "../../pages/student/recommendations";
import ErrorMessage from "../ErrorMessage";
import { buttonClass, primaryClass, ResourceStatus } from "./StudentUI";

export default function InterestDialog() {
  const { mode } = useInterests();
  return mode && <InterestForm key={mode} mode={mode} />;
}

function InterestForm({ mode }) {
  const { interests, categories, saveInterests, closeInterests } = useInterests();
  const { catalog } = useStudentLibrary();
  const [selected, setSelected] = useState(() => interestOptions(interests.map((category) => ({ category }))));
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const heading = useRef(null);
  const editing = mode === "edit";
  const saved = interestOptions(interests.map((category) => ({ category })));
  const unavailable = saved.filter(({ key }) => !categories.some((item) => item.key === key));

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    heading.current.focus();
    return () => element.close();
  }, []);

  function toggle(option) {
    setSelected((current) => current.some(({ key }) => key === option.key)
      ? current.filter(({ key }) => key !== option.key) : [...current, option]);
  }

  function save(skipped) {
    try {
      saveInterests(skipped ? [] : selected.map(({ label }) => label), skipped);
    } catch {
      setError("Your browser could not save these preferences. Try again or close this dialog.");
    }
  }

  return <dialog ref={dialog} aria-labelledby="reading-interests-title" aria-describedby="reading-interests-description"
    onCancel={(event) => { event.preventDefault(); closeInterests(); }}
    className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-[#dce5f0] bg-white text-[#102d57] shadow-xl backdrop:bg-[#082f61]/55">
    <form onSubmit={(event) => { event.preventDefault(); save(false); }}>
      <div className="bg-[#edf5ff] p-4 sm:p-6">
        <h2 ref={heading} tabIndex={-1} id="reading-interests-title" className="text-xl font-bold sm:text-2xl">
          {editing ? "Edit Reading Interests" : "Discover Your Next Great Read!"}
        </h2>
        <p id="reading-interests-description" className="mt-2 text-sm text-slate-700">
          Choose any categories you enjoy. Your interests are saved for this student account in this browser.
        </p>
      </div>
      <div className="p-4 sm:p-6">
        <ResourceStatus resource={catalog} label="catalog categories" />
        {!categories.length && !catalog.loading && !catalog.error &&
          <p className="mb-3 text-sm text-slate-600">The catalog has no categories to choose from yet.</p>}
        <fieldset className="min-w-0 border-0 p-0">
          <legend className="mb-2 font-semibold">Reading categories</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[...categories, ...unavailable].map((option) => {
              const checked = selected.some(({ key }) => key === option.key);
              return <label key={option.key} className={"flex min-w-0 cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm " +
                (checked ? "border-blue-600 bg-blue-50 font-semibold text-blue-900" : "border-[#dce5f0] bg-white hover:bg-slate-50")}>
                <input type="checkbox" className="mt-1 shrink-0 accent-blue-700" checked={checked} onChange={() => toggle(option)} />
                <span className="min-w-0 break-words">{option.label}
                  {unavailable.includes(option) && <small className="block text-slate-600">Saved interest · no matching catalog category</small>}
                </span>
              </label>;
            })}
          </div>
        </fieldset>
        <p className="mt-3 text-sm text-slate-600" aria-live="polite">{selected.length} selected</p>
        <ErrorMessage message={error} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className={primaryClass}>{editing ? "Save Changes" : "Personalize My Library"}</button>
          <button type="button" className={buttonClass} onClick={editing ? closeInterests : () => save(true)}>
            {editing ? "Cancel" : "Skip for Now"}
          </button>
        </div>
      </div>
    </form>
  </dialog>;
}

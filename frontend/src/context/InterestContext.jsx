import { createContext, useContext, useEffect, useState } from "react";
import { useStudentLibrary } from "./StudentLibraryContext";
import { interestOptions } from "../pages/student/recommendations";

const InterestContext = createContext(null);

function readPreference(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(stored?.interests)) return null;
    return { interests: interestOptions(stored.interests.map((category) => ({ category }))).map(({ label }) => label) };
  } catch {
    return null;
  }
}

export function InterestProvider({ studentId, children }) {
  const key = "libbrigade_interests_" + studentId;
  const { catalog } = useStudentLibrary();
  const [preference, setPreference] = useState(() => readPreference(key));
  const [editing, setEditing] = useState(false);
  const [dismissedOnboarding, setDismissedOnboarding] = useState(false);
  const interests = preference?.interests || [];
  const categories = interestOptions(catalog.items || []);
  const mode = editing ? "edit" : !preference && !dismissedOnboarding && catalog.items ? "onboarding" : null;

  useEffect(() => {
    function sync(event) {
      if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
        setPreference(readPreference(key));
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  function saveInterests(selected, skipped = false) {
    const next = { interests: selected, skipped };
    localStorage.setItem(key, JSON.stringify(next));
    setPreference(next);
    setEditing(false);
  }

  function closeInterests() {
    if (editing) setEditing(false);
    else setDismissedOnboarding(true);
  }

  return <InterestContext.Provider value={{ interests, categories, mode, saveInterests, closeInterests, editInterests: () => setEditing(true) }}>
    {children}
  </InterestContext.Provider>;
}

export function useInterests() {
  return useContext(InterestContext);
}

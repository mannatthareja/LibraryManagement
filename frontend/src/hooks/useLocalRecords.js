import { useEffect, useState } from "react";

function readRecords(key, defaults) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : defaults;
  } catch {
    return defaults;
  }
}

export function recordsForStudent(records, studentId) {
  return records.filter((record) => record &&
    String(record.userId ?? record.studentId ?? "") === String(studentId));
}

export default function useLocalRecords(key, defaults) {
  const [records, setRecords] = useState(() => readRecords(key, defaults));

  useEffect(() => {
    function sync(event) {
      if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
        setRecords(readRecords(key, defaults));
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, defaults]);

  function updateRecords(update) {
    const current = readRecords(key, defaults);
    const next = update(current);
    if (next !== current) localStorage.setItem(key, JSON.stringify(next));
    setRecords(next);
  }

  return [records, updateRecords];
}

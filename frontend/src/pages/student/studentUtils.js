export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

export function formatFine(value) {
  return value == null ? "—" : "₹" + Number(value).toLocaleString("en-IN");
}

export function currentLoans(items) {
  return items.filter(({ status }) => status === "issued" || status === "overdue");
}

export function loanTotals(items) {
  const today = new Date().toISOString().slice(0, 10);
  const dueSoon = items.filter(({ status, dueDate }) => {
    if (status !== "issued" || !dueDate) return false;
    const days = (Date.parse(dueDate.slice(0, 10)) - Date.parse(today)) / 86400000;
    return days >= 0 && days <= 3;
  });
  return {
    dueSoon: dueSoon.length,
    overdue: items.filter(({ status }) => status === "overdue").length,
    fine: items.reduce((sum, loan) => sum + Number(loan.fineAmount ?? loan.fine ?? 0), 0),
  };
}

export function libraryHours() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", hourCycle: "h23",
  }).formatToParts();
  const hour = Number(parts.find(({ type }) => type === "hour")?.value);
  const sunday = parts.some(({ type, value }) => type === "weekday" && value === "Sun");
  return !sunday && hour >= 8 && hour < 20;
}

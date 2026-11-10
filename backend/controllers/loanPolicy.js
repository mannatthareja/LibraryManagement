const DAY_MS = 24 * 60 * 60 * 1000;

function positiveIntegerSetting(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

const LOAN_PERIOD_DAYS = positiveIntegerSetting("LOAN_PERIOD_DAYS", 14);
const DAILY_OVERDUE_FINE = positiveIntegerSetting("DAILY_OVERDUE_FINE", 10);

function calendarDate(value) {
  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) {
      throw Object.assign(new Error("Date must use YYYY-MM-DD format."), {
        status: 400,
      });
    }

    const [, year, month, day] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      throw Object.assign(new Error("Date is not a valid calendar date."), {
        status: 400,
      });
    }
    return date;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw Object.assign(new Error("A valid date is required."), { status: 400 });
  }

  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function addCalendarDays(value, days) {
  const date = calendarDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function calculateFine(dueDate, completedDate = new Date()) {
  const due = calendarDate(dueDate);
  const completed = calendarDate(completedDate);
  const lateDays = Math.max(Math.floor((completed.getTime() - due.getTime()) / DAY_MS), 0);
  return lateDays * DAILY_OVERDUE_FINE;
}

function currentStatusAndFine(transaction, asOf = new Date()) {
  if (transaction.status === "returned") {
    return { status: "returned", fineAmount: transaction.fineAmount };
  }

  const fineAmount = calculateFine(transaction.dueDate, asOf);
  return {
    status: fineAmount > 0 ? "overdue" : "issued",
    fineAmount,
  };
}

module.exports = {
  LOAN_PERIOD_DAYS,
  DAILY_OVERDUE_FINE,
  addCalendarDays,
  calculateFine,
  calendarDate,
  currentStatusAndFine,
};
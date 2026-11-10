const test = require("node:test");
const assert = require("node:assert/strict");
const {
  LOAN_PERIOD_DAYS,
  addCalendarDays,
  calculateFine,
  currentStatusAndFine,
} = require("../controllers/loanPolicy");

test("default loan period matches the existing 14-day demo policy", () => {
  assert.equal(LOAN_PERIOD_DAYS, 14);
  assert.equal(addCalendarDays("2026-08-10", LOAN_PERIOD_DAYS).toISOString(), "2026-08-24T00:00:00.000Z");
});

test("due date is not late and each following calendar day costs ten", () => {
  assert.equal(calculateFine("2026-08-24", "2026-08-24"), 0);
  assert.equal(calculateFine("2026-08-24", "2026-08-25"), 10);
  assert.equal(calculateFine("2026-08-24", "2026-08-27"), 30);
});

test("active transaction status and fine are calculated as of the requested date", () => {
  assert.deepEqual(
    currentStatusAndFine({ status: "issued", dueDate: "2026-08-24", fineAmount: 0 }, "2026-08-26"),
    { status: "overdue", fineAmount: 20 },
  );
});

test("invalid calendar dates are rejected", () => {
  assert.throws(() => addCalendarDays("2026-02-30", 1), { status: 400 });
});
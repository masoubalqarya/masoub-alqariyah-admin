import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateDailyAttendance,
  calculateShiftWindow,
  calculateEmployeeShiftDays,
  dateKeysInRange,
  defaultReportPeriod,
  getAssignedShiftIds,
  getEmployeeShiftOffsets,
  isWorkingDay,
  summarizePeriodAttendance,
  summarizeMonthlyAttendance,
  timeLabel,
} from "./calculations.js";

const morning = {
  id: "morning",
  active: true,
  startPrayer: "Fajr",
  startOffsetMinutes: 20,
  endTime: "12:00",
  endNextDay: false,
  graceMinutes: 10,
};
const employee = { id: "ahmed", isActive: true, zkUserId: "1", startOffsetMinutes: 0, endOffsetMinutes: 0 };
const prayers = { fajr: "05:00", maghrib: "18:15" };
const punch = (time) => ({ zkUserId: "1", eventTimeRaw: time });

test("manual shifts calculate without prayer data and retain employee offsets and grace", () => {
  const manual = { ...morning, startType: "fixed", startTime: "08:00" };
  const day = calculateDailyAttendance({ employee: { ...employee, startOffsetMinutes: 5 }, shift: manual, shiftDate: "2026-10-21", events: [punch("2026-10-21 08:20:00")] });
  assert.equal(timeLabel(day.expectedStart), "08:05");
  assert.equal(day.lateMinutes, 5);
  const shiftedPrayers = calculateDailyAttendance({ employee: { ...employee, startOffsetMinutes: 5 }, shift: manual, shiftDate: "2026-10-21", prayers: { fajr: "04:00", maghrib: "17:00" }, events: [punch("2026-10-21 08:20:00")] });
  assert.equal(shiftedPrayers.expectedStart.getTime(), day.expectedStart.getTime());
});

test("morning arrival inside grace has no lateness", () => {
  const day = calculateDailyAttendance({
    employee, shift: morning, shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:25:00")],
  });
  assert.equal(day.lateMinutes, 0);
  assert.equal(day.lastPunch, null);
});

test("attendance counts a punch exactly two hours before the adjusted shift start", () => {
  const [day] = calculateEmployeeShiftDays({
    employee: { ...employee, startOffsetMinutes: 15 },
    shifts: [{ ...morning, startType: "fixed", startTime: "01:00" }],
    shiftDate: "2026-10-21",
    events: [
      punch("2026-10-20 23:14:59"),
      punch("2026-10-20 23:15:00"),
      punch("2026-10-21 13:29:59"),
      punch("2026-10-21 13:30:00"),
    ],
    now: new Date("2026-10-21T14:00:00+03:00"),
  });

  assert.equal(day.status, "onTime");
  assert.deepEqual(day.punches.map((event) => event.eventTimeRaw), [
    "2026-10-20 23:15:00",
    "2026-10-21 13:29:59",
  ]);
  assert.equal(summarizePeriodAttendance([day], 60).presentShifts, 1);
});

test("arrival after grace is 15 minutes late", () => {
  const day = calculateDailyAttendance({
    employee, shift: morning, shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:45:00")],
  });
  assert.equal(timeLabel(day.expectedStart), "05:20");
  assert.equal(timeLabel(day.graceDeadline), "05:30");
  assert.equal(day.lateMinutes, 15);
});

test("employee start offset changes deadline", () => {
  const day = calculateDailyAttendance({
    employee: { ...employee, startOffsetMinutes: 15 }, shift: morning,
    shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:50:00")],
  });
  assert.equal(timeLabel(day.expectedStart), "05:35");
  assert.equal(timeLabel(day.graceDeadline), "05:45");
  assert.equal(day.lateMinutes, 5);
});

test("evening shift owns punches after midnight", () => {
  const evening = {
    ...morning, id: "evening", startPrayer: "Maghrib", startOffsetMinutes: 15,
    endTime: "02:00", endNextDay: true,
  };
  const window = calculateShiftWindow("2026-10-21", evening, employee, prayers);
  assert.equal(timeLabel(window.expectedStart), "18:30");
  assert.equal(timeLabel(window.expectedEnd), "02:00");
  const day = calculateDailyAttendance({
    employee, shift: evening, shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 18:29:00"), punch("2026-10-22 01:51:00")],
  });
  assert.equal(day.punchCount, 2);
  assert.equal(timeLabel(day.lastPunch), "01:51");
  assert.equal(day.shiftDate, "2026-10-21");
});

test("morning and evening punch windows do not overlap for a normal day", () => {
  const evening = { ...morning, startPrayer: "Maghrib", endTime: "02:00", endNextDay: true };
  const first = calculateShiftWindow("2026-10-21", morning, employee, prayers);
  const second = calculateShiftWindow("2026-10-21", evening, employee, prayers);
  assert.ok(first.windowEnd < second.windowStart);
});

test("configured weekly days off are excluded from working days", () => {
  assert.equal(isWorkingDay({ ...employee, weeklyOffDays: [5] }, "2026-10-23"), false);
  assert.equal(isWorkingDay({ ...employee, weeklyOffDays: [5] }, "2026-10-24"), true);
});

test("inactive template still calculates for an employee already assigned to it", () => {
  const day = calculateDailyAttendance({ employee, shift: { ...morning, active: false },
    shiftDate: "2026-10-21", prayers, events: [punch("2026-10-21 05:25:00")] });
  assert.equal(day.status, "onTime");
});

test("manual adjustment preserves raw late result and changes effective lateness", () => {
  const day = calculateDailyAttendance({
    employee, shift: morning, shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:51:00")],
    override: { waivedLateMinutes: 21, reason: "Manager approved" },
  });
  assert.equal(day.rawLateMinutes, 21);
  assert.equal(day.lateMinutes, 0);
  assert.equal(day.punchCount, 1);
});

for (const [late, applies, deductible] of [
  [59, false, 0], [60, true, 60], [61, true, 61], [78, true, 78],
]) {
  test(`Option B at ${late} minutes`, () => {
    const summary = summarizeMonthlyAttendance([{ firstPunch: new Date(), lateMinutes: late }], 60);
    assert.equal(summary.deductionApplies, applies);
    assert.equal(summary.deductibleMinutes, deductible);
  });
}

test("period deductions use only whole deductible hours", () => {
  const days = [{ shiftDate: "2026-10-21", lateMinutes: 90 }];
  const summary = summarizePeriodAttendance(days, 60, 20);
  assert.equal(summary.deductibleHours, 1);
  assert.equal(summary.monthlyDeductionSar, 20);
  assert.equal(summarizePeriodAttendance([{ lateMinutes: 59 }], 30, 20).monthlyDeductionSar, 0);
  assert.equal(summarizePeriodAttendance(days, 91).monthlyDeductionSar, 0);
  assert.equal(summarizePeriodAttendance(days, 60).monthlyDeductionSar, null);
  assert.equal(summarizePeriodAttendance(days, 60, 0).monthlyDeductionSar, 0);
});

const evening = {
  id: "evening", startPrayer: "Maghrib", startOffsetMinutes: 15,
  endTime: "02:00", endNextDay: true, graceMinutes: 10,
};

test("per-shift adjustments independently affect lateness and overnight departure", () => {
  const worker = {
    ...employee, startOffsetMinutes: 5, endOffsetMinutes: 10,
    shiftOffsets: {
      morning: { startOffsetMinutes: 15, endOffsetMinutes: -30 },
      evening: { startOffsetMinutes: -10, endOffsetMinutes: 20 },
    },
  };
  const rows = calculateEmployeeShiftDays({ employee: worker, shifts: [morning, evening],
    shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:50:00"), punch("2026-10-21 11:25:00"),
      punch("2026-10-21 18:35:00"), punch("2026-10-22 02:15:00")],
    now: new Date("2026-10-22T04:00:00+03:00") });
  assert.deepEqual(rows.map((row) => timeLabel(row.expectedStart)), ["05:35", "18:20"]);
  assert.deepEqual(rows.map((row) => timeLabel(row.expectedEnd)), ["11:30", "02:20"]);
  assert.deepEqual(rows.map((row) => row.lateMinutes), [5, 5]);
  assert.deepEqual(rows.map((row) => row.punchCount), [2, 2]);
  assert.equal(summarizePeriodAttendance(rows, 10).deductibleMinutes, 10);
});

test("legacy adjustments remain defaults while explicit zero overrides them for manual shifts", () => {
  const worker = { ...employee, startOffsetMinutes: 15, endOffsetMinutes: -30,
    shiftOffsets: { morning: { startOffsetMinutes: 0, endOffsetMinutes: 0 } } };
  assert.deepEqual(getEmployeeShiftOffsets(worker, "evening"), { startOffsetMinutes: 15, endOffsetMinutes: -30 });
  const manual = { ...morning, startType: "fixed", startTime: "08:00" };
  const window = calculateShiftWindow("2026-10-21", manual, worker);
  assert.equal(timeLabel(window.expectedStart), "08:00");
  assert.equal(timeLabel(window.expectedEnd), "12:00");
  assert.deepEqual(getEmployeeShiftOffsets({}, "morning"), { startOffsetMinutes: 0, endOffsetMinutes: 0 });
});

test("report defaults to today and one calendar month earlier, clamped to month end", () => {
  assert.deepEqual(defaultReportPeriod("2026-10-21"), { start: "2026-09-21", end: "2026-10-21" });
  assert.deepEqual(defaultReportPeriod("2026-03-31"), { start: "2026-02-28", end: "2026-03-31" });
  assert.deepEqual(defaultReportPeriod("2024-03-31"), { start: "2024-02-29", end: "2024-03-31" });
  assert.deepEqual(defaultReportPeriod("2027-01-05"), { start: "2026-12-05", end: "2027-01-05" });
});

test("custom date range includes both endpoints and rejects invalid ranges", () => {
  assert.deepEqual(dateKeysInRange("2026-09-28", "2026-10-02"),
    ["2026-09-28", "2026-09-29", "2026-09-30", "2026-10-01", "2026-10-02"]);
  assert.throws(() => dateKeysInRange("2026-10-02", "2026-09-28"));
  assert.throws(() => dateKeysInRange("2026-02-30", "2026-03-01"));
  assert.throws(() => dateKeysInRange("2025-01-01", "2026-03-01"));
});

test("legacy shift ID remains a one-shift assignment", () => {
  assert.deepEqual(getAssignedShiftIds({ shiftId: "morning" }), ["morning"]);
  assert.deepEqual(getAssignedShiftIds({ shiftId: "morning", shiftIds: ["morning", "evening"] }), ["morning", "evening"]);
});

test("two shifts calculate independent late minutes, absence, and overnight punches", () => {
  const worker = { ...employee, shiftIds: ["morning", "evening"] };
  const rows = calculateEmployeeShiftDays({ employee: worker, shifts: [morning, evening],
    shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:45:00"), punch("2026-10-21 11:55:00"),
      punch("2026-10-21 18:45:00"), punch("2026-10-22 01:55:00")],
    now: new Date("2026-10-22T03:00:00+03:00") });
  assert.deepEqual(rows.map((row) => row.punchCount), [2, 2]);
  assert.deepEqual(rows.map((row) => row.lateMinutes), [15, 5]);
  assert.equal(summarizePeriodAttendance(rows, 20).totalLateMinutes, 20);
  const morningOnly = calculateEmployeeShiftDays({ employee: worker, shifts: [morning, evening],
    shiftDate: "2026-10-21", prayers, events: [punch("2026-10-21 05:25:00")],
    now: new Date("2026-10-22T03:00:00+03:00") });
  assert.deepEqual(morningOnly.map((row) => row.status), ["onTime", "absent"]);
  assert.equal(summarizePeriodAttendance(morningOnly, 60).absentShifts, 1);
});

test("legacy waiver applies only to its original shift", () => {
  const worker = { ...employee, shiftId: "evening", shiftIds: ["morning", "evening"] };
  const rows = calculateEmployeeShiftDays({ employee: worker, shifts: [morning, evening],
    shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 05:45:00"), punch("2026-10-21 18:45:00")],
    overrides: [{ employeeId: "ahmed", shiftDate: "2026-10-21", waivedLateMinutes: 5 }],
    now: new Date("2026-10-22T03:00:00+03:00") });
  assert.deepEqual(rows.map((row) => row.lateMinutes), [15, 0]);
});

test("overlapping buffered windows are flagged without double-counting", () => {
  const overlapping = { ...evening, startPrayer: "Maghrib", startOffsetMinutes: -300,
    endTime: "18:00", endNextDay: false };
  const rows = calculateEmployeeShiftDays({ employee, shifts: [morning, overlapping],
    shiftDate: "2026-10-21", prayers,
    events: [punch("2026-10-21 12:00:00")],
    now: new Date("2026-10-22T03:00:00+03:00") });
  assert.deepEqual(rows.map((row) => row.status), ["conflict", "conflict"]);
  assert.equal(summarizePeriodAttendance(rows, 60).scheduledShifts, 0);
});

test("previous night and next morning buffered windows cannot count the same punch", () => {
  const longNight = { ...evening, endTime: "03:00" };
  const worker = { ...employee, shiftIds: ["morning", "evening"] };
  const rows = calculateEmployeeShiftDays({ employee: worker, shifts: [morning, longNight],
    shiftDate: "2026-10-22", prayers,
    neighborPrayers: { "2026-10-21": prayers, "2026-10-23": prayers },
    events: [punch("2026-10-22 04:00:00")],
    now: new Date("2026-10-23T05:00:00+03:00") });
  assert.equal(rows[0].status, "conflict");
  assert.equal(rows[0].punchCount, 0);
});

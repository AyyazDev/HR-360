import { Event } from "../Models/EventModel.js";
import Employee from "../Models/EmployeeModel.js";
import { AttendanceRecord, STATUSES } from "../Models/HrModels.js";
import { escapeRegex, fail } from "./validate.js";

// The company works Monday to Saturday.
const isWorkingDay = (date) => new Date(`${date}T00:00:00Z`).getUTCDay() !== 0;

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

export const checkMonth = (res, month) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) fail(res, "Please choose a valid month");
  return month;
};

export const checkDate = (res, date) => {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date)
    fail(res, "Please choose a valid date");
  return date;
};

export const workingDays = (month, holidays = new Set()) => {
  const [y, m] = month.split("-").map(Number);
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).filter(
    (d) => isWorkingDay(d) && !holidays.has(d)
  );
};

const localDate = (value) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(value);

// Company holidays are the "Holiday" events on the team calendar.
export const holidaySet = async () => {
  const days = new Set();
  for (const { start, end } of await Event.find({ type: "Holiday" }).select("start end").lean()) {
    for (let t = start.getTime(), i = 0; localDate(t) <= localDate(end) && i < 31; t += 86400000, i++) days.add(localDate(t));
  }
  return days;
};

export const isDayOff = (date, holidays) => !isWorkingDay(date) || holidays.has(date);

// Active employees who had joined by the end of the month
export const employeesFor = async (month) =>
  (await Employee.find({ status: { $ne: "Inactive" } }).sort({ name: 1 }).lean()).filter(
    (e) => !e.joinDate || e.joinDate <= `${month}-31`
  );

export const employeeByEmail = (email) =>
  Employee.findOne({ email: { $regex: `^\\s*${escapeRegex(email)}\\s*$`, $options: "i" } }).lean();

export const countRecords = (records) => {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  records.forEach((r) => (counts[r.status] += 1));
  return counts;
};

export const monthRecords = (month, filter = {}) =>
  AttendanceRecord.find({ ...filter, date: { $gte: `${month}-01`, $lte: `${month}-31` } }).sort({ date: 1 }).lean();

// Days that have passed (since joining) with nothing marked
export const unmarkedDays = (month, records, joinDate, holidays) => {
  const marked = new Set(records.map((r) => r.date));
  return workingDays(month, holidays).filter((d) => d <= today() && (!joinDate || d >= joinDate) && !marked.has(d)).length;
};

export const netPay = (p) =>
  Math.max(0, Math.round(p.earned + p.allowance + p.bonus - p.absenceDeduction - p.otherDeduction));

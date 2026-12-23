import express from "express";
import asyncHandler from "express-async-handler";
import { protect, admin } from "../Middleware/AuthMiddleware.js";
import { AttendanceRecord, Payslip, STATUSES } from "../Models/HrModels.js";
import { checkDate, checkMonth, countRecords, employeeByEmail, employeesFor, holidaySet, isDayOff, monthRecords, today, unmarkedDays } from "../utils/hr.js";
import { fail } from "../utils/validate.js";

const route = express.Router();
route.use(protect);

// The signed-in employee's own attendance
route.get(
  "/me",
  asyncHandler(async (req, res) => {
    const month = checkMonth(res, req.query.month);
    const me = await employeeByEmail(req.user.email);
    if (!me) return res.json({ linked: false, records: [], counts: countRecords([]), unmarked: 0 });
    const records = await monthRecords(month, { employee: me._id });
    res.json({ linked: true, records, counts: countRecords(records), unmarked: unmarkedDays(month, records, me.joinDate, await holidaySet()) });
  })
);

route.use(admin);

route.get(
  "/day",
  asyncHandler(async (req, res) => {
    const date = checkDate(res, req.query.date);
    const [people, records] = await Promise.all([employeesFor(date.slice(0, 7)), AttendanceRecord.find({ date }).lean()]);
    const marked = new Map(records.map((r) => [String(r.employee), r.status]));
    res.json(
      people
        .filter((e) => !e.joinDate || e.joinDate <= date)
        .map((e) => ({ employee: e._id, name: e.name, dept: e.dept, status: marked.get(String(e._id)) || "" }))
    );
  })
);

route.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const month = checkMonth(res, req.query.month);
    const [people, records, holidays] = await Promise.all([employeesFor(month), monthRecords(month), holidaySet()]);
    res.json(
      people.map((e) => {
        const own = records.filter((r) => String(r.employee) === String(e._id));
        return {
          employee: e._id,
          name: e.name,
          email: e.email,
          dept: e.dept,
          ...countRecords(own),
          unmarked: unmarkedDays(month, own, e.joinDate, holidays),
        };
      })
    );
  })
);

// Mark or correct one day for several employees
route.post(
  "/",
  asyncHandler(async (req, res) => {
    const date = checkDate(res, req.body?.date);
    if (date > today()) fail(res, "Attendance cannot be marked for a future date");
    if (isDayOff(date, await holidaySet())) fail(res, "This is a Sunday or a company holiday, so there is no attendance to mark");
    const rows = req.body.rows;
    if (!Array.isArray(rows) || !rows.length) fail(res, "Mark at least one employee");

    const people = new Map((await employeesFor(date.slice(0, 7))).map((e) => [String(e._id), e]));
    for (const row of rows) {
      const person = row && people.get(String(row.employee));
      if (!person || !STATUSES.includes(row.status)) fail(res, "Invalid attendance entry");
      if (person.joinDate && date < person.joinDate) fail(res, `${person.name} had not joined on this date`);
    }
    const ids = rows.map((r) => r.employee);
    const paid = await Payslip.findOne({ month: date.slice(0, 7), status: "Paid", employee: { $in: ids } });
    if (paid) fail(res, `Salary for ${paid.name} is already paid for this month, so attendance is locked`);

    await AttendanceRecord.bulkWrite(
      rows.map((r) => ({
        updateOne: { filter: { employee: r.employee, date }, update: { $set: { status: r.status } }, upsert: true },
      }))
    );
    res.json({ message: "Attendance saved", count: rows.length });
  })
);

export default route;

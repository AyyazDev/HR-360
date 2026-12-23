import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { protect, admin } from "../Middleware/AuthMiddleware.js";
import { Payslip } from "../Models/HrModels.js";
import { holidaySet, checkMonth, countRecords, employeeByEmail, employeesFor, monthRecords, netPay, today, unmarkedDays, workingDays } from "../utils/hr.js";
import { fail } from "../utils/validate.js";

const route = express.Router();
route.use(protect);

route.get(
  "/me",
  asyncHandler(async (req, res) => {
    const me = await employeeByEmail(req.user.email);
    res.json(me ? await Payslip.find({ employee: me._id }).sort({ month: -1 }) : []);
  })
);

route.use(admin);

const list = (month) => Payslip.find({ month }).sort({ name: 1 });

route.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await list(checkMonth(res, req.query.month)));
  })
);

// Create or refresh the month's payslips from salary and attendance.
// Paid payslips are never changed; manual adjustments are kept.
route.post(
  "/generate",
  asyncHandler(async (req, res) => {
    const month = checkMonth(res, req.body?.month);
    if (month > today().slice(0, 7)) fail(res, "Payroll cannot be generated for a future month");
    const [people, records, existing, holidays] = await Promise.all([employeesFor(month), monthRecords(month), list(month), holidaySet()]);
    const slips = new Map(existing.map((s) => [String(s.employee), s]));
    const days = workingDays(month, holidays);

    for (const e of people) {
      const slip = slips.get(String(e._id)) || new Payslip({ employee: e._id, month });
      if (slip.status === "Paid") continue;
      const own = records.filter((r) => String(r.employee) === String(e._id));
      const counts = countRecords(own);
      const salary = e.salary || 0;
      const payable = days.filter((d) => !e.joinDate || d >= e.joinDate).length;
      const perDay = salary / days.length;
      Object.assign(slip, counts, {
        name: e.name,
        email: e.email,
        dept: e.dept,
        designation: e.designation,
        salary,
        workingDays: days.length,
        earned: Math.round(perDay * payable), // pro-rata for new joiners
        unmarked: unmarkedDays(month, own, e.joinDate, holidays),
        absenceDeduction: Math.round(perDay * (counts.absent + counts.half * 0.5)),
      });
      slip.net = netPay(slip);
      await slip.save();
    }
    res.json(await list(month));
  })
);

const findSlip = async (req, res) =>
  (mongoose.isValidObjectId(req.params.id) && (await Payslip.findById(req.params.id))) ||
  fail(res, "Payslip not found", 404);

route.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const slip = await findSlip(req, res);
    if (slip.status === "Paid") fail(res, "A paid payslip cannot be changed");
    for (const key of ["allowance", "bonus", "otherDeduction"]) {
      if (req.body?.[key] === undefined) continue;
      const value = Number(req.body[key]);
      if (!Number.isFinite(value) || value < 0) fail(res, "Enter amounts of 0 or more");
      slip[key] = value;
    }
    slip.net = netPay(slip);
    res.json(await slip.save());
  })
);

route.post(
  "/:id/pay",
  asyncHandler(async (req, res) => {
    const slip = await findSlip(req, res);
    if (slip.status === "Paid") fail(res, "This salary is already marked as paid");
    const lastDay = workingDays(slip.month, await holidaySet()).at(-1);
    if (slip.month === today().slice(0, 7) && today() < lastDay) {
      fail(res, `This month's salary can be marked as paid from ${lastDay}, after attendance is complete`);
    }
    slip.status = "Paid";
    slip.paidAt = new Date();
    res.json(await slip.save());
  })
);

export default route;

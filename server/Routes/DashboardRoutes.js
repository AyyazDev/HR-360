// One call with everything an employee or client sees on their dashboard.
import express from "express";
import asyncHandler from "express-async-handler";
import { protect } from "../Middleware/AuthMiddleware.js";
import Task from "../Models/TaskModel.js";
import ChatMessage from "../Models/ChatModel.js";
import { Event } from "../Models/EventModel.js";
import { Payslip } from "../Models/HrModels.js";
import { countRecords, employeeByEmail, monthRecords, today } from "../utils/hr.js";
import { dateOf, statusOf, visibleTo } from "../utils/tasks.js";

const route = express.Router();

route.get(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    const [tasks, unread] = await Promise.all([
      Task.find(visibleTo(req.user)).select("title status priority deadline assigneeName").lean(),
      ChatMessage.countDocuments({ to: req.user._id, readAt: null, deletedAt: null }),
    ]);
    tasks.forEach((t) => (t.deadline = dateOf(t.deadline)));
    const counts = { todo: 0, progress: 0, review: 0, done: 0 };
    tasks.forEach((t) => (counts[statusOf(t.status)] += 1));
    const open = tasks
      .filter((t) => statusOf(t.status) !== "done")
      .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
    const data = {
      counts,
      unread,
      overdue: open.filter((t) => t.deadline && t.deadline < today()).length,
      upcoming: open.slice(0, 5).map((t) => ({ ...t, status: statusOf(t.status) })),
    };

    if (req.user.role === "Employee") {
      data.events = await Event.find({ end: { $gte: new Date(`${today()}T00:00:00Z`) } }).sort({ start: 1 }).limit(4);
      const me = await employeeByEmail(req.user.email);
      if (me) {
        data.attendance = countRecords(await monthRecords(today().slice(0, 7), { employee: me._id }));
        data.payslip = await Payslip.findOne({ employee: me._id }).sort({ month: -1 }).select("month net status");
      }
    }
    res.json(data);
  })
);

export default route;

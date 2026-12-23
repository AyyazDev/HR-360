// Scrum-style tasks. Admins see everything; everyone else only sees tasks
// they created or were assigned.
import { today } from "../utils/hr.js";
import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { protect } from "../Middleware/AuthMiddleware.js";
import Task, { PRIORITIES, STATUSES } from "../Models/TaskModel.js";
import User from "../Models/UserModel.js";
import { visibleTo, statusOf, dateOf } from "../utils/tasks.js";
import { fail, requireText } from "../utils/validate.js";

const route = express.Router();
route.use(protect);

const isAdmin = (user) => user.role === "Admin";
const owns = (task, user) => String(task.createdBy) === String(user._id);

const view = (t) => ({
  ...t.toObject(),
  status: statusOf(t.status),
  deadline: dateOf(t.deadline),
  priority: PRIORITIES.includes(t.priority) ? t.priority : "Medium",
});

const findVisible = async (req, res) =>
  (mongoose.isValidObjectId(req.params.id) &&
    (await Task.findOne({ _id: req.params.id, ...visibleTo(req.user) }))) ||
  fail(res, "Task not found", 404);

// Who the signed-in user may give work to. Clients cannot assign.
const assignable = (user) => {
  if (user.role === "Client") return [];
  // work is only given to the team, never to a client
  return User.find({ role: { $in: ["Admin", "Employee"] } }).select("name role").sort({ name: 1 });
};

const apply = async (req, res, task) => {
  const body = req.body || {};
  for (const key of ["title", "details", "deadline"]) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== "string") fail(res, "Invalid value");
    task[key] = body[key];
  }
  if (task.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(task.deadline) && task.isModified("deadline")) fail(res, "Due date is not valid");
  if (task.deadline && task.isModified("deadline") && task.deadline < today()) fail(res, "Due date cannot be in the past");
  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) fail(res, "Priority must be Low, Medium or High");
    task.priority = body.priority;
  }
  if (body.assignee !== undefined && req.user.role !== "Client") {
    if (!body.assignee) {
      task.assignee = undefined;
      task.assigneeName = "";
    } else {
      const person = (await assignable(req.user)).find((u) => String(u._id) === body.assignee);
      if (!person) fail(res, "You cannot assign this person");
      task.assignee = person._id;
      task.assigneeName = person.name;
    }
  }
};

route.get("/people", asyncHandler(async (req, res) => res.json(await assignable(req.user))));

route.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json((await Task.find(visibleTo(req.user)).sort({ createdAt: -1 })).map(view));
  })
);

route.post(
  "/",
  asyncHandler(async (req, res) => {
    requireText(res, { Title: req.body?.title });
    const task = new Task({ createdBy: req.user._id, creatorName: req.user.name });
    await apply(req, res, task);
    res.status(201).json(view(await task.save()));
  })
);

// Only the creator or an admin can change the content of a task.
route.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const task = await findVisible(req, res);
    if (!isAdmin(req.user) && !owns(task, req.user)) fail(res, "Only the creator or an admin can edit this task", 403);
    await apply(req, res, task);
    res.json(view(await task.save()));
  })
);

// Anyone who can see the task can move it on the board.
route.put(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const task = await findVisible(req, res);
    if (!STATUSES.includes(req.body?.status)) fail(res, "Unknown status");
    task.status = req.body.status;
    res.json(view(await task.save()));
  })
);

route.post(
  "/:id/comments",
  asyncHandler(async (req, res) => {
    const task = await findVisible(req, res);
    requireText(res, { Comment: req.body?.text });
    task.comments.push({ by: req.user._id, name: req.user.name, text: req.body.text.trim() });
    res.status(201).json(view(await task.save()));
  })
);

route.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const task = await findVisible(req, res);
    if (!isAdmin(req.user) && !owns(task, req.user)) fail(res, "Only the creator or an admin can delete this task", 403);
    await task.deleteOne();
    res.json({ message: "Task deleted" });
  })
);

export default route;

import express from "express";
import asyncHandler from "express-async-handler";
import { protect, allow } from "../Middleware/AuthMiddleware.js";
import { Event } from "../Models/EventModel.js";
import { requireText, fail } from "../utils/validate.js";

export const eventRoute = express.Router();

eventRoute.use(protect, allow("Admin", "Employee"));
eventRoute.get(
  "/",
  asyncHandler(async (req, res) => res.json(await Event.find({})))
);
const eventData = (res, body = {}) => {
  const { title, start, end, details, type } = body;
  requireText(res, { Title: title, "Start date": start, "End date": end });
  if (new Date(end) < new Date(start)) fail(res, "The end cannot be before the start");
  return { title, start, end, details, type };
};

// Holidays affect attendance and salary, so only an admin can set them.
const holidayCheck = (req, res, data) => {
  if (data.type === "Holiday" && req.user.role !== "Admin") fail(res, "Only an admin can add a holiday", 403);
};

// Employees can change their own events; admins can change any.
const ownEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) fail(res, "Event not found", 404);
  if (req.user.role !== "Admin" && String(event.createdBy) !== String(req.user._id))
    fail(res, "You can only change events that you created", 403);
  return event;
};

eventRoute.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = eventData(res, req.body);
    holidayCheck(req, res, data);
    res.status(201).json(await Event.create({ ...data, createdBy: req.user._id, createdByName: req.user.name }));
  })
);
eventRoute.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const event = await ownEvent(req, res);
    const data = eventData(res, req.body);
    holidayCheck(req, res, data);
    event.set(data);
    res.json(await event.save());
  })
);
eventRoute.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await (await ownEvent(req, res)).deleteOne();
    res.sendStatus(204);
  })
);

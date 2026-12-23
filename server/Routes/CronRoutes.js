// A daily database write and read, so the free Atlas cluster is never paused for
// inactivity: one run adds a scrum meeting to the calendar, the next removes it,
// so the data never grows.
import asyncHandler from "express-async-handler";
import { Event } from "../Models/EventModel.js";
import { holidaySet, isDayOff, today } from "../utils/hr.js";

// only the event made here carries this mark, so nothing else is ever deleted
const AUTO = { title: "Scrum meeting", createdByName: "HR 360 (automatic)" };

const nextWorkingDay = async () => {
  const holidays = await holidaySet();
  let date = today();
  while (isDayOff(date, holidays)) {
    date = new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  }
  return date;
};

export default asyncHandler(async (req, res) => {
  // Vercel sends this header when a CRON_SECRET variable is set on the project
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401);
    throw new Error("Not authorized");
  }

  const { deletedCount } = await Event.deleteMany(AUTO);
  if (deletedCount) return res.json({ action: "removed" });

  const date = await nextWorkingDay();
  await Event.create({
    ...AUTO,
    type: "Meeting",
    details: "Daily scrum: what was done, what is next, any blockers.",
    start: new Date(`${date}T10:00:00+05:00`),
    end: new Date(`${date}T10:15:00+05:00`),
  });
  res.json({ action: "added", date });
});

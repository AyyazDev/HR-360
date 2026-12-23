import mongoose from "mongoose";

const required = (label) => ({ type: String, required: [true, `${label} is required`] });

export const Event = mongoose.model(
  "Event",
  new mongoose.Schema({
    title: { ...required("Title"), trim: true, maxlength: [200, "Title is too long"] },
    start: { type: Date, required: [true, "Start date is required"] },
    end: { type: Date, required: [true, "End date is required"] },
    details: { type: String, trim: true, maxlength: [1000, "Details are too long"] },
    type: { type: String, enum: ["Meeting", "Deadline", "Holiday", "Other"], default: "Meeting" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdByName: String,
  })
);


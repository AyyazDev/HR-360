// Tasks. They live in the old "tasks" collection, so earlier tasks show up too.
import mongoose from "mongoose";

export const STATUSES = ["todo", "progress", "review", "done"];
export const PRIORITIES = ["Low", "Medium", "High"];

const person = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

const schema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: [150, "Title is too long"] },
    details: { type: String, trim: true, maxlength: [2000, "Details are too long"] },
    priority: { type: String, default: "Medium" },
    status: { type: String, default: "todo" },
    deadline: { type: String, default: "" },
    createdBy: person,
    assignee: person,
    creatorName: String, // names, shown on the card
    assigneeName: String,
    comments: [{ by: person, name: String, text: { type: String, maxlength: 500 }, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export default mongoose.model("Task", schema);

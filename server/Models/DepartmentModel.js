import mongoose from "mongoose";

const count = (label) => ({ type: Number, default: 0, min: [0, `${label} cannot be negative`] });

const departmentSchema = mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    head: { type: String, required: [true, "Department head is required"], trim: true },
    description: { type: String, trim: true, maxlength: [160, "Description is too long"] },
    monthlyBudget: count("Monthly budget"),
    openPositions: count("Open positions"),
    activeProjects: count("Active projects"),
    projectsDone: count("Completed projects"),
  },
  { timestamps: true }
);

const Department = mongoose.model("Department", departmentSchema);

export default Department;

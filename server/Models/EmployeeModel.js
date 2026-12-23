import mongoose from "mongoose";

const employeeSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
    },
    dept: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    phone: { type: String, trim: true },
    joinDate: { type: String, match: [/^\d{4}-\d{2}-\d{2}$/, "Joining date is not valid"] },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    image: {
      type: String,
    },
    designation: {
      type: String,
      required: [true, "Designation is required"],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, "Experience is required"],
      min: [0, "Experience cannot be negative"],
      default: 0,
    },
    salary: {
      type: Number,
      required: [true, "Salary is required"],
      min: [0, "Salary cannot be negative"],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Employee = mongoose.model("Employee", employeeSchema);

export default Employee;
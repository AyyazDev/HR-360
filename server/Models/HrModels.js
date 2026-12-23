import mongoose from "mongoose";

export const STATUSES = ["present", "absent", "late", "half", "leave"];
const employee = { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true };
const amount = { type: Number, default: 0, min: [0, "Amounts cannot be negative"] };

const attendanceSchema = new mongoose.Schema(
  { employee, date: { type: String, required: true }, status: { type: String, enum: STATUSES, required: true } },
  { timestamps: true }
);
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true }); // one mark per person per day

const payslipSchema = new mongoose.Schema(
  {
    employee,
    month: { type: String, required: true },
    name: String,
    email: String,
    dept: String,
    designation: String,
    salary: amount,
    workingDays: amount,
    earned: amount,
    present: amount,
    late: amount,
    half: amount,
    leave: amount,
    absent: amount,
    unmarked: amount,
    absenceDeduction: amount,
    allowance: amount,
    bonus: amount,
    otherDeduction: amount,
    net: amount,
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
    paidAt: Date,
  },
  { timestamps: true }
);
payslipSchema.index({ employee: 1, month: 1 }, { unique: true });

export const AttendanceRecord = mongoose.model("AttendanceRecord", attendanceSchema);
export const Payslip = mongoose.model("Payslip", payslipSchema);

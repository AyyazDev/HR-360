// "Departments" are the departments (the collection name is historical).
import express from "express";
import asyncHandler from "express-async-handler";
import Department from "../Models/DepartmentModel.js";
import Employee from "../Models/EmployeeModel.js";
import { admin, protect } from "../Middleware/AuthMiddleware.js";
import { assignSent, escapeRegex, fail } from "../utils/validate.js";

const departmentRoute = express.Router();
const FIELDS = ["name", "head", "description", "monthlyBudget", "openPositions", "activeProjects", "projectsDone"];
departmentRoute.use(protect, admin);

const findOr404 = async (req, res) =>
  (await Department.findById(req.params.id)) || fail(res, "Department not found", 404);

const sameName = (a) => String(a || "").trim().toLowerCase();

// Headcount and salary cost always come from the employee records, never typed by hand.
const withTeam = async (departments) => {
  const people = await Employee.find({ status: { $ne: "Inactive" } }).select("dept salary").lean();
  return departments.map((d) => {
    const team = people.filter((p) => sameName(p.dept) === sameName(d.name));
    return {
      ...d.toObject(),
      employeeCount: team.length,
      salaryCost: team.reduce((sum, p) => sum + (p.salary || 0), 0),
    };
  });
};

const inDept = (name) => ({ dept: { $regex: `^\\s*${escapeRegex(name.trim())}\\s*$`, $options: "i" } });

const save = async (req, res, department) => {
  const oldName = department.isNew ? null : department.name;
  assignSent(department, req.body || {}, FIELDS);
  await department.validate();
  const clash = await Department.findOne({
    name: { $regex: `^\\s*${escapeRegex(department.name)}\\s*$`, $options: "i" },
    _id: { $ne: department._id },
  });
  if (clash) fail(res, "A department with this name already exists");
  const saved = await department.save();
  if (oldName && sameName(oldName) !== sameName(saved.name))
    await Employee.updateMany(inDept(oldName), { dept: saved.name });
  return saved;
};

departmentRoute.get(
  "/all",
  asyncHandler(async (req, res) => {
    res.json(await withTeam(await Department.find({}).sort({ name: 1 })));
  })
);

departmentRoute.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json((await withTeam([await findOr404(req, res)]))[0]);
  })
);

departmentRoute.post(
  "/",
  asyncHandler(async (req, res) => {
    res.status(201).json(await save(req, res, new Department()));
  })
);

departmentRoute.put(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json(await save(req, res, await findOr404(req, res)));
  })
);

departmentRoute.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const department = await findOr404(req, res);
    if (await Employee.exists(inDept(department.name)))
      fail(res, "Move this department's employees to another department before deleting it");
    await department.deleteOne();
    res.json({ message: "Department deleted" });
  })
);

export default departmentRoute;

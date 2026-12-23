// "Employees" are the employee records (the collection name is historical).
import { renameEverywhere } from "../utils/rename.js";
import express from "express";
import asyncHandler from "express-async-handler";
import Employee from "../Models/EmployeeModel.js";
import User from "../Models/UserModel.js";
import { isDemo } from "../utils/demo.js";
import { AttendanceRecord, Payslip } from "../Models/HrModels.js";
import { admin, protect } from "../Middleware/AuthMiddleware.js";
import { assignSent, checkEmail, checkPassword, escapeRegex, fail, requireText } from "../utils/validate.js";

const employeeRoute = express.Router();
const FIELDS = ["name", "email", "phone", "dept", "designation", "experience", "salary", "joinDate", "status", "image"];
employeeRoute.use(protect, admin);

const findOr404 = async (req, res) =>
  (await Employee.findById(req.params.id)) || fail(res, "Employee not found", 404);

const sameEmail = (email) => ({ $regex: `^${escapeRegex(email)}$`, $options: "i" });
const findLogin = (email) => User.findOne({ email: sameEmail(email) });

// A person and their login are one thing: they are created, renamed and removed together.
const save = async (req, res, employee) => {
  const isNew = employee.isNew;
  const oldEmail = employee.email;
  const { role = "Employee", password } = req.body || {};
  assignSent(employee, req.body || {}, FIELDS);
  await employee.validate();
  if (employee.isModified("email")) {
    checkEmail(res, employee.email);
    if (await Employee.findOne({ email: sameEmail(employee.email), _id: { $ne: employee._id } })) {
      fail(res, "An employee with this email already exists");
    }
  }

  const changedEmail = !isNew && employee.email.toLowerCase() !== oldEmail.toLowerCase();
  const login = await findLogin(isNew ? employee.email : oldEmail);
  if (changedEmail && login) {
    // the testing account is public, so it must not be able to move somebody's login
    if (isDemo(login.email) || isDemo(req.user.email)) fail(res, "The testing account cannot change a login email.", 403);
  }
  if (changedEmail && (await findLogin(employee.email))) fail(res, "Another login already uses this email");
  if (isNew && login?.role === "Client") fail(res, "This email belongs to a client account");

  const createLogin = !login && (isNew || Boolean(password));
  if (createLogin) {
    requireText(res, { Password: password });
    checkPassword(res, password);
    if (!["Employee", "Admin"].includes(role)) fail(res, "Role must be Employee or Admin");
  }

  await employee.save();
  if (createLogin) {
    await User.create({ role, name: employee.name, email: employee.email, password, phone: employee.phone });
  } else if (!isNew && login && !isDemo(login.email)) {
    const oldName = login.name;
    login.name = employee.name;
    login.email = employee.email;
    await login.save();
    if (oldName !== login.name) await renameEverywhere(login._id, oldName, login.name);
  }
  return employee;
};

employeeRoute.get(
  "/all",
  asyncHandler(async (req, res) => {
    res.json(await Employee.find({}).sort({ _id: -1 }));
  })
);

employeeRoute.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const employee = await findOr404(req, res);
    res.json({ ...employee.toObject(), hasLogin: Boolean(await findLogin(employee.email)) });
  })
);

employeeRoute.post(
  "/",
  asyncHandler(async (req, res) => {
    res.status(201).json(await save(req, res, new Employee()));
  })
);

employeeRoute.put(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json(await save(req, res, await findOr404(req, res)));
  })
);

employeeRoute.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const employee = await findOr404(req, res);
    const used =
      (await Payslip.exists({ employee: employee._id })) || (await AttendanceRecord.exists({ employee: employee._id }));
    if (used) fail(res, "This employee has attendance or payroll history. Set their status to Inactive instead.");
    await employee.deleteOne();
    const login = await findLogin(employee.email);
    const removable =
      login && !isDemo(login.email) && String(login._id) !== String(req.user._id) &&
      (login.role === "Employee" || !isDemo(req.user.email));
    if (removable) await login.deleteOne();
    res.json({ message: "Employee deleted" });
  })
);

export default employeeRoute;

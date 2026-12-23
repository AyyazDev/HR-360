// Resets the database to clean demo data. DELETES everything except the three
// accounts in KEEP.   Run:  node scripts/seed-demo.js --yes
import crypto from "crypto";
import "dotenv/config";
import mongoose from "mongoose";
import User from "../Models/UserModel.js";
import Employee from "../Models/EmployeeModel.js";
import Department from "../Models/DepartmentModel.js";
import Task from "../Models/TaskModel.js";
import ChatMessage from "../Models/ChatModel.js";
import { Event } from "../Models/EventModel.js";
import { AttendanceRecord, Payslip } from "../Models/HrModels.js";
import { countRecords, netPay, today, workingDays } from "../utils/hr.js";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../utils/demo.js";

const KEEP = ["ayyaz567@gmail.com", "asjad789@gmail.com", "babarazam123@gmail.com"];

if (!process.argv.includes("--yes")) {
  process.stdout.write("This deletes all data except the three kept accounts. Add --yes to continue.\n");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URL, process.env.SEED_DB ? { dbName: process.env.SEED_DB } : {});
const db = mongoose.connection.db;
const users = db.collection("users");

// The admin account was registered with a yopmail address: keep its password.
if (!(await users.findOne({ email: KEEP[0] }))) {
  const old = await users.findOne({ email: "ayyaz567@yopmail.com" });
  if (!old) throw new Error("No ayyaz567 account found, nothing was changed");
  await users.updateOne({ _id: old._id }, { $set: { email: KEEP[0], role: "Admin", isAdmin: true } });
}
if ((await users.countDocuments({ email: { $in: KEEP } })) !== 3) throw new Error("A kept account is missing, nothing was deleted");

await users.deleteMany({ email: { $nin: KEEP } });
// drop the other collections completely, then create them again with their indexes
for (const { name } of await db.listCollections().toArray()) if (name !== "users") await db.collection(name).drop();
for (const model of [Employee, Department, Task, ChatMessage, Event, AttendanceRecord, Payslip]) await model.createIndexes();
await users.updateMany({}, { $unset: { resetCode: "", resetExpires: "", resetTries: "", resetCount: "", resetWindow: "", lastSeen: "" } });

const demo = await User.create({ role: "Admin", name: "Demo User", email: DEMO_EMAIL, password: DEMO_PASSWORD });
const [ayyaz, asjad, babar] = await Promise.all(KEEP.map((email) => User.findOne({ email })));
for (const [user, name] of [[ayyaz, "Ayyaz"], [asjad, "Asjad Ali"], [babar, "Babar Azam"]]) {
  user.name = name;
  await user.save();
}

await Department.create(
  [
    ["Software Development", "Usman Tariq", "Web and mobile application development", 1100000, 2, 3, 6],
    ["Quality Assurance", "Ayesha Siddiqui", "Manual and automated testing of releases", 400000, 1, 2, 5],
    ["UI/UX Design", "Hina Raza", "Product design, wireframes and prototypes", 450000, 1, 2, 4],
    ["DevOps", "Bilal Ahmed", "Servers, deployments and monitoring", 500000, 0, 1, 3],
    ["Digital Marketing", "Sarah Mitchell", "SEO, content and social media", 400000, 1, 4, 7],
  ].map(([name, head, description, monthlyBudget, openPositions, activeProjects, projectsDone]) => ({ name, head, description, monthlyBudget, openPositions, activeProjects, projectsDone }))
);

const people = [
  ["Usman Tariq", "Software Development", "Engineering Lead", 8, 320000],
  ["Demo User", "Software Development", "Full Stack Developer", 3, 180000, DEMO_EMAIL],
  ["Babar Azam", "Software Development", "Frontend Developer", 2, 140000, KEEP[2]],
  ["Hamza Sheikh", "Software Development", "Backend Developer", 4, 200000],
  ["Ayesha Siddiqui", "Quality Assurance", "QA Lead", 6, 230000],
  ["Fatima Noor", "Quality Assurance", "QA Engineer", 2, 110000],
  ["Hina Raza", "UI/UX Design", "Design Lead", 5, 210000],
  ["James Wilson", "UI/UX Design", "Product Designer", 4, 190000],
  ["Bilal Ahmed", "DevOps", "DevOps Lead", 7, 290000],
  ["Zainab Malik", "DevOps", "Cloud Engineer", 3, 170000],
  ["Sarah Mitchell", "Digital Marketing", "Marketing Manager", 6, 240000],
  ["Ali Hassan", "Digital Marketing", "SEO Specialist", 2, 95000],
  ["Mahnoor Iqbal", "Digital Marketing", "Content Writer", 1, 80000],
  ["Saad Mehmood", "Software Development", "Junior Developer", 1, 75000],
];
// portrait for each person: dashboard/public/images/team/N.jpg (free Unsplash photos, kept in the project)
const picture = {"Usman Tariq":9,"Demo User":15,"Babar Azam":5,"Hamza Sheikh":1,"Ayesha Siddiqui":14,"Fatima Noor":12,"Hina Raza":16,"James Wilson":11,"Bilal Ahmed":3,"Zainab Malik":8,"Sarah Mitchell":6,"Ali Hassan":7,"Mahnoor Iqbal":10,"Saad Mehmood":13};
const employees = await Employee.create(
  people.map(([name, dept, designation, experience, salary, email], i) => {
        return {
      name, dept, designation, experience, salary,
      email: email || `${name.toLowerCase().replace(/ /g, ".")}@hr360.demo`,
      phone: `0300-55500${String(i + 10)}`,
      joinDate: `${2022 + (i % 3)}-0${(i % 8) + 1}-10`,
      image: `/images/team/${picture[name]}.jpg`,
    };
  })
);

// everybody in People has a login (so they appear in chat); random passwords nobody knows
for (const e of employees) {
  if (!(await User.exists({ email: e.email }))) {
    await User.create({ role: "Employee", name: e.name, email: e.email, password: `${crypto.randomBytes(9).toString("base64url")}#7` });
  }
}

// the two kept accounts that have no record in People get their photo on the account itself
await users.updateOne({ email: KEEP[0] }, { $set: { avatar: "/images/team/2.jpg" } });
await users.updateOne({ email: KEEP[1] }, { $set: { avatar: "/images/team/4.jpg" } });

// attendance and payroll: last month paid, this month marked up to today
const now = today();
const thisMonth = now.slice(0, 7);
const [year, month] = thisMonth.split("-").map(Number);
const lastMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
const statusFor = (i, d) => {
  const n = (i * 7 + d * 3) % 23;
  return n === 0 ? "absent" : n === 5 ? "late" : n === 11 ? "leave" : n === 17 && d % 2 ? "half" : "present";
};
const records = [];
for (const [i, e] of employees.entries())
  for (const date of [...workingDays(lastMonth), ...workingDays(thisMonth).filter((d) => d <= now)])
    records.push({ employee: e._id, date, status: statusFor(i, Number(date.slice(8))) });
await AttendanceRecord.create(records);

const days = workingDays(lastMonth).length;
await Payslip.create(
  employees.map((e) => {
    const counts = countRecords(records.filter((r) => String(r.employee) === String(e._id) && r.date.startsWith(lastMonth)));
    const slip = {
      employee: e._id, month: lastMonth, name: e.name, email: e.email, dept: e.dept, designation: e.designation,
      salary: e.salary, workingDays: days, earned: e.salary, ...counts, unmarked: 0,
      absenceDeduction: Math.round((e.salary / days) * (counts.absent + counts.half / 2)),
      allowance: 5000, bonus: 0, otherDeduction: 0, status: "Paid", paidAt: new Date(`${thisMonth}-01T06:00:00Z`),
    };
    return { ...slip, net: netPay(slip) };
  })
);

const day = (offset) => new Date(Date.parse(`${now}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
const tasks = [
  ["Design the new client portal", "progress", "High", 6, ayyaz, demo],
  ["Fix slow loading on reports page", "todo", "High", 3, ayyaz, demo],
  ["Write test cases for payroll", "review", "Medium", 5, demo, demo],
  ["Update onboarding checklist", "done", "Low", -4, ayyaz, demo],
  ["Add export to PDF for invoices", "todo", "Medium", 12, asjad, demo],
  ["Change the logo on the website", "progress", "Low", 8, asjad, babar],
  ["Payment gateway not responding", "review", "High", 2, demo, ayyaz],
  ["Monthly SEO report", "done", "Medium", -2, demo, ayyaz],
  ["Prepare quarterly performance reviews", "todo", "Medium", 20, demo, ayyaz],
  ["Set up staging server", "progress", "High", 4, ayyaz, babar],
  ["Mobile layout for dashboard", "done", "Medium", -6, demo, babar],
  ["Need a new booking form", "todo", "Low", 15, asjad, demo],
];
await Task.create(
  tasks.map(([title, status, priority, due, from, to]) => ({
    title, status, priority, deadline: day(due), createdBy: from._id, creatorName: from.name, assignee: to._id, assigneeName: to.name,
    details: "Sample task for the demo.",
    comments: status === "todo" ? [] : [{ by: to._id, name: to.name, text: "Working on it, will update soon." }],
  }))
);

const chats = [
  [ayyaz, demo, "Assalam o alaikum! How is the client portal going?"],
  [demo, ayyaz, "Walaikum assalam. Design is done, building the screens now."],
  [ayyaz, demo, "Great. Please update the task board today."],
  [asjad, demo, "Hi, can we get an update on the payment issue?"],
  [demo, asjad, "It is in review. We will release the fix this week."],
  [babar, demo, "Staging server is almost ready."],
  [ayyaz, babar, "Please share the deployment notes."],
];
await ChatMessage.create(chats.map(([from, to, text]) => ({ from: from._id, to: to._id, text })));

const at = (date, time) => new Date(`${date}T${time}:00+05:00`);
const events = [
  ["Daily stand-up", "Meeting", day(1), "10:00", "10:30"],
  ["Sprint planning", "Meeting", day(4), "11:00", "12:30"],
  ["Client demo", "Meeting", day(7), "15:00", "16:00"],
  ["Portal release", "Deadline", day(12), "17:00", "18:00"],
  ["Team lunch", "Other", day(16), "13:00", "14:30"],
];
for (const y of [year, year + 1, year + 2])
  for (const [md, title] of [["02-05", "Kashmir Day"], ["03-23", "Pakistan Day"], ["05-01", "Labour Day"], ["08-14", "Independence Day"], ["12-25", "Quaid-e-Azam Day"]])
    if (`${y}-${md}` >= day(-30)) events.push([title, "Holiday", `${y}-${md}`, "09:00", "18:00"]);
await Event.create(
  events.map(([title, type, date, from, to]) => ({
    title, type, start: at(date, from), end: at(date, to), createdBy: demo._id, createdByName: demo.name,
  }))
);

for (const name of ["users", "employees", "departments", "tasks", "attendancerecords", "payslips", "events", "chatmessages"])
  process.stdout.write(`${name}: ${await db.collection(name).countDocuments()}\n`);
await mongoose.disconnect();

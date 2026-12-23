import "./slowbuffer-shim.js";
import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDatabase from "./config/MongoDb.js";
import employeeRoute from "./Routes/EmployeeRoutes.js";
import userRouter from "./Routes/UserRoutes.js";
import departmentRouter from "./Routes/DepartmentRoutes.js";
import taskRoute from "./Routes/TaskRoutes.js";
import dashboardRoute from "./Routes/DashboardRoutes.js";
import { eventRoute } from "./Routes/EventRoutes.js";
import attendanceRoute from "./Routes/AttendanceRoutes.js";
import payrollRoute from "./Routes/PayrollRoutes.js";
import chatRoute from "./Routes/ChatRoutes.js";
import cronScrum from "./Routes/CronRoutes.js";
import { errorHandler, notFound } from "./Middleware/Errors.js";

connectDatabase().catch((error) => console.error("MongoDB connection error:", error.message));

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ ok: true }));
// run once a day by the cron job in vercel.json
app.get("/api/cron/scrum", cronScrum);
app.use("/api/employees", employeeRoute);
app.use("/api/registers", userRouter);
app.use("/api/users", userRouter);
app.use("/api/departments", departmentRouter);
app.use("/api/tasks", taskRoute);
app.use("/api/dashboard", dashboardRoute);
app.use("/api/events", eventRoute);
app.use("/api/attendance", attendanceRoute);
app.use("/api/payroll", payrollRoute);
app.use("/api/chat", chatRoute);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 1000;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));

export default app;

import React, { useEffect, useState } from "react";
import axios from "axios";
import RecordForm from "./RecordForm";
import { todayText } from "./shared";

const blank = () => ({ role: "Employee", name: "", email: "", password: "", phone: "", dept: "", designation: "", experience: 0, salary: "", joinDate: todayText(), status: "Active", image: "", hasLogin: false });
// clients only need a login; everybody else also gets an employee record
const addUrl = (values) => (values.role === "Client" ? "/api/users" : "/api/employees");

const EmployeeForm = ({ id }) => {
  const [departments, setDepartments] = useState([]);
  const [initial] = useState(() => (id ? { ...blank(), joinDate: "" } : blank()));

  useEffect(() => {
    axios
      .get("/api/departments/all")
      .then(({ data }) => setDepartments(data.map((d) => d.name.trim())))
      .catch(() => {});
  }, []);

  const fields = (values) => {
    const client = !id && values.role === "Client";
    return [
      !id && { name: "role", label: "Account type", options: ["Employee", "Admin", "Client"], required: true },
      { name: "name", label: "Full name", required: true, maxLength: 40 },
      { name: "email", label: "Email (used to sign in)", type: "email", required: true, maxLength: 60 },
      (!id || !values.hasLogin) && {
        name: "password", label: id ? "Create a login password (optional)" : "Login password", type: "password",
        required: !id, minLength: 6, maxLength: 20, autoComplete: "new-password",
        placeholder: "6-20 characters with a number and a symbol",
      },
      { name: "phone", label: "Phone", type: "tel", maxLength: 20, pattern: "[0-9+\\- ]{7,20}" },
      !client && { name: "dept", label: "Department", options: departments, required: true },
      !client && { name: "designation", label: "Job designation", required: true, maxLength: 40 },
      !client && { name: "experience", label: "Experience (years)", type: "number", min: 0, max: 50, required: true },
      !client && { name: "salary", label: "Monthly salary (Rs.)", type: "number", min: 0, max: 9999999, required: true },
      !client && { name: "joinDate", label: "Joining date", type: "date" },
      !client && { name: "status", label: "Status", options: ["Active", "Inactive"], required: true },
      !client && { name: "image", label: "Photo URL (optional)", type: "text" },
    ].filter(Boolean);
  };

  return (
    <RecordForm
      title={id ? "Edit Person/Account" : "Add Person/Account"}
      url={id ? "/api/employees" : addUrl}
      id={id}
      back="/employees"
      initial={initial}
      fields={fields}
    />
  );
};

export default EmployeeForm;

import React, { useEffect, useState } from "react";
import axios from "axios";
import RecordForm from "./RecordForm";

const blank = { name: "", head: "", description: "", monthlyBudget: "", openPositions: 0, activeProjects: 0, projectsDone: 0 };

const DepartmentForm = ({ id }) => {
  const [people, setPeople] = useState([]);

  useEffect(() => {
    axios
      .get("/api/employees/all")
      .then(({ data }) => setPeople(data.map((p) => p.name)))
      .catch(() => {});
  }, []);

  return (
    <RecordForm
      title={id ? "Edit Department" : "Add New Department"}
      url="/api/departments"
      id={id}
      back="/departments"
      initial={blank}
      fields={[
        { name: "name", label: "Department name", required: true, maxLength: 40 },
        { name: "head", label: "Department head", options: people, required: true },
        { name: "description", label: "What this team does", maxLength: 160 },
        { name: "monthlyBudget", label: "Monthly salary budget (Rs.)", type: "number", min: 0, required: true },
        { name: "openPositions", label: "Open positions (hiring)", type: "number", min: 0, required: true },
        { name: "activeProjects", label: "Active projects", type: "number", min: 0, required: true },
        { name: "projectsDone", label: "Completed projects", type: "number", min: 0, required: true },
      ]}
    />
  );
};

export default DepartmentForm;

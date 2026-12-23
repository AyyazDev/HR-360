import React, { useEffect, useState } from "react";
import axios from "axios";
import { errorText } from "../../api";
import TopTotal from "./TopTotal";
import HrSummary from "./HrSummary";
import TaskStatistics from "./TaskStatistics";
import TeamStatistics from "./TeamStatistics";
import { useSelector } from "react-redux";

const Main = () => {
  const departmentList = useSelector((state) => state.departmentList);
  const { departments } = departmentList;
  const employeeList = useSelector((state) => state.employeeList);
  const { employees } = employeeList;
  // task numbers for the card and the progress chart
  const [tasks, setTasks] = useState(null);
  const [tasksError, setTasksError] = useState("");
  useEffect(() => {
    axios
      .get("/api/dashboard")
      .then(({ data }) => setTasks(data))
      .catch((e) => setTasksError(errorText(e)));
  }, []);

  return (
    <>
      <section className="content-main">
        <div className="content-header">
          <h2 className="content-title"> Admin Dashboard </h2>
        </div>
        <HrSummary />
        {/* Top Total */}
        <TopTotal departments={departments} employees={employees} tasks={tasks} />

        <div className="row">
          {/* STATICS */}
          <TaskStatistics data={tasks} error={tasksError} />
          <TeamStatistics employees={employees} />
        </div>
      </section>
    </>
  );
};

export default Main;

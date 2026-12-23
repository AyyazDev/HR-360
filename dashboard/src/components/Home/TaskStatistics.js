import React from "react";
import { Link } from "react-router-dom";
import ChartCard from "./ChartCard";

const STAGES = [["todo", "To do"], ["progress", "In progress"], ["review", "Review"], ["done", "Done"]];

const TaskStatistics = ({ data, error }) => {
  const total = data ? STAGES.reduce((sum, [key]) => sum + data.counts[key], 0) : 0;

  return (
    <ChartCard title="Task progress" empty={data && !total}
      subtitle={data ? `${total} tasks · ${data.overdue} overdue` : error || "Loading..."}>
      {data && (
        <div className="progress-chart">
          {STAGES.map(([key, label]) => (
            <div className="stage" key={key}>
              <span>{label}</span>
              <div><i style={{ width: `${(data.counts[key] / total) * 100}%` }} /></div>
              <b>{data.counts[key]}</b>
            </div>
          ))}
          <h6>Next deadlines</h6>
          <ul>
            {data.upcoming.slice(0, 3).map((t) => (
              <li key={t._id}>
                <Link to="/tasks">{t.title}</Link>
                <small>{t.deadline || "No date"}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
};

export default TaskStatistics;

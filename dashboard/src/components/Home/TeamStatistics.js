import React from "react";
import ChartCard from "./ChartCard";

const COLORS = ["#2a78d6", "#1baf7a", "#eda100", "#008300", "#4a3aa7"];
const R = 70;
const LENGTH = 2 * Math.PI * R;

const TeamStatistics = ({ employees = [] }) => {
  const counts = {};
  employees.forEach((e) => {
    const name = e.dept || "Unassigned";
    counts[name] = (counts[name] || 0) + 1;
  });
  let data = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  // only as many slices as there are colours; the rest are grouped
  if (data.length > COLORS.length) {
    const rest = data.slice(COLORS.length - 1).reduce((sum, [, n]) => sum + n, 0);
    data = [...data.slice(0, COLORS.length - 1), ["Other", rest]];
  }
  const total = employees.length;
  let start = 0;

  return (
    <ChartCard title="Team statistics" subtitle="Employees by department" empty={!total}>
      <div className="donut">
        <svg viewBox="0 0 180 180" role="img" aria-label="Employees by department">
          {data.map(([name, n], i) => {
            const length = (n / total) * LENGTH;
            const offset = -start;
            start += length;
            return (
              <circle key={name} cx="90" cy="90" r={R} fill="none" stroke={COLORS[i]} strokeWidth="30"
                strokeDasharray={`${Math.max(length - 2, 0)} ${LENGTH}`} strokeDashoffset={offset}
                transform="rotate(-90 90 90)">
                <title>{`${name}: ${n}`}</title>
              </circle>
            );
          })}
          <text x="90" y="90" className="donut-total">{total}</text>
          <text x="90" y="110" className="donut-label">employees</text>
        </svg>
        <ul>
          {data.map(([name, n], i) => (
            <li key={name}>
              <i style={{ background: COLORS[i] }} />
              <span>{name}</span>
              <b>{n}</b>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
};

export default TeamStatistics;

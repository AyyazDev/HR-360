import React, { useEffect, useRef } from "react";
import Sidebar from "../sidebar";
import Header from "../Header";

export const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
export const todayText = () => new Intl.DateTimeFormat("en-CA").format(new Date());
export const thisMonth = () => todayText().slice(0, 7);
export const STATUS_LABELS = { present: "Present", absent: "Absent", late: "Late", half: "Half day", leave: "Leave" };

export const AdminPage = ({ title, actions, children }) => (
  <>
    <Sidebar />
    <main className="main-wrap">
      <Header />
      <section className="content-main">
        <div className="content-header">
          <h2 className="content-title">{title}</h2>
          <div className="toolbar">{actions}</div>
        </div>
        {children}
      </section>
    </main>
  </>
);

export const Stats = ({ items }) => (
  <div className="stat-grid">
    {items.map(([label, value, icon]) => (
      <div className="stat" key={label}>
        <i className={`fas ${icon}`}></i>
        <span>
          <small>{label}</small>
          <b>{value}</b>
        </span>
      </div>
    ))}
  </div>
);

// In narrow spaces each row turns into a card (see .table-wrap in theme.css),
// so every cell needs to know its column name.
export const Table = ({ head, empty, children }) => {
  const body = useRef(null);
  useEffect(() => {
    body.current.querySelectorAll("tr").forEach((row) =>
      Array.from(row.children).forEach((cell, i) => cell.setAttribute("data-label", head[i]))
    );
  });
  return (
    <div className="table-wrap">
      <div className="table-card">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>{children}</tbody>
        </table>
        {empty && <p className="empty-note">{empty}</p>}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { errorText } from "../../api";
import { Stats, money } from "../hr/shared";
import { COLUMNS, PRIORITY_TONE, STATUS_NAME } from "../tasks/constants";
import { SHORTCUTS } from "./Shortcuts";

const GUIDE = {
  Employee: [
    ["fa-tasks", "Task board", "Move your tasks from To do to Done and add comments.", "/tasks"],
    ["fa-clipboard-check", "Attendance & salary", "See your monthly attendance and download payslips.", "/empattendance"],
    ["fa-comment", "Private chat", "Message a colleague; only the two of you can read it.", "/empchat"],
    ["fa-calendar", "Team calendar", "Click a date to add a meeting, click an event to edit it.", "/empcalendar"],
    ["fa-user-circle", "My profile", "Change your photo, phone number and password.", "/profile"],
  ],
  Client: [
    ["fa-plus-circle", "Raise a request", "Tell us what you need; only you and the company can see it.", "/tasks?new=1"],
    ["fa-tasks", "Track progress", "Follow each request from To do to Done and comment on it.", "/tasks"],
    ["fa-comment", "Private chat", "Talk directly with your contact person.", "/clientchat"],
    ["fa-user-circle", "My profile", "Change your photo, phone number and password.", "/profile"],
  ],
};

const RoleDashboard = () => {
  const me = useSelector((state) => state.userLogin.userInfo);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get("/api/dashboard")
      .then((r) => setData(r.data))
      .catch((e) => setError(errorText(e)));
  }, []);

  const client = me.role === "Client";
  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;
  const done = total ? Math.round((data.counts.done / total) * 100) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <section className="content-main">
      <div className="welcome">
        <div>
          <h2>
            {greeting}, {me.name}
          </h2>
          <p>{new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link to="/tasks?new=1" className="btn btn-light">
          <i className="fas fa-plus"></i> {client ? "New request" : "New task"}
        </Link>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {!data && !error && <p className="empty-note">Loading...</p>}
      {data && (
        <>
          <Stats
            items={[
              [client ? "Open requests" : "Open tasks", total - data.counts.done, "fa-tasks"],
              ["Overdue", data.overdue, "fa-clock"],
              ["Unread messages", data.unread, "fa-comment"],
              ...(client
                ? [["Completed", data.counts.done, "fa-check-circle"]]
                : [["Present this month", data.attendance ? data.attendance.present + data.attendance.late + data.attendance.half : "—", "fa-user-check"]]),
            ]}
          />
          <div className="dash-grid">
            <div className="panel">
              <h5>{client ? "Request progress" : "My progress"}</h5>
              <div className="progress-line">
                <span style={{ width: `${done}%` }} />
              </div>
              <p className="hint">{done}% completed</p>
              <div className="status-row">
                {COLUMNS.map(([key, label]) => (
                  <div key={key}>
                    <b>{data.counts[key]}</b>
                    <small>{label}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel">
              <h5>Next due</h5>
              {data.upcoming.map((t) => (
                <Link to="/tasks" className="list-row" key={t._id}>
                  <span>
                    {t.title}
                    <small>
                      {STATUS_NAME[t.status]} · {t.deadline || "No due date"}
                    </small>
                  </span>
                  <span className={`pill pill-${PRIORITY_TONE[t.priority] || "warning"}`}>{t.priority}</span>
                </Link>
              ))}
              {!data.upcoming.length && <p className="empty-note">Nothing pending.</p>}
            </div>
            {!client && (
              <div className="panel">
                <h5>Upcoming events</h5>
                {(data.events || []).map((e) => (
                  <Link to="/empcalendar" className="list-row" key={e._id}>
                    <span>
                      {e.title}
                      <small>{new Date(e.start).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small>
                    </span>
                    <span className="pill pill-plain">{e.type}</span>
                  </Link>
                ))}
                {!data.events?.length && <p className="empty-note">No upcoming events.</p>}
                {data.payslip && (
                  <p className="hint">
                    Last payslip ({data.payslip.month}): <b>{money(data.payslip.net)}</b> · {data.payslip.status}
                  </p>
                )}
              </div>
            )}
            <div className="panel">
              <h5>Keyboard shortcuts</h5>
              <p className="hint">Press G, then the letter.</p>
              <div className="keys">
                {Object.entries(SHORTCUTS[me.role]).map(([key, [to, label]]) => (
                  <Link to={to} key={key}>
                    <kbd>G</kbd>
                    <kbd>{key.toUpperCase()}</kbd> {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      <h4 className="section-title">How to use your workspace</h4>
      <div className="guide-grid">
        {GUIDE[me.role].map(([icon, title, text, to]) => (
          <Link to={to} className="guide" key={title}>
            <i className={`fas ${icon}`}></i>
            <b>{title}</b>
            <span>{text}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RoleDashboard;

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { errorText } from "../api";
import Page from "../components/layout/Page";
import { COLUMNS, PRIORITY_TONE, STATUS_NAME } from "../components/tasks/constants";
import TaskDialog from "../components/tasks/TaskDialog";

const today = new Intl.DateTimeFormat("en-CA").format(new Date());

const Tasks = () => {
  const me = useSelector((state) => state.userLogin.userInfo);
  const location = useLocation();
  const [tasks, setTasks] = useState(null);
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState(() => (new URLSearchParams(location.search).has("new") ? {} : null));
  const [error, setError] = useState("");
  const client = me.role === "Client";

  useEffect(() => {
    Promise.all([axios.get("/api/tasks"), axios.get("/api/tasks/people")])
      .then(([t, p]) => {
        setTasks(t.data);
        setPeople(p.data);
      })
      .catch((e) => {
        setTasks([]);
        setError(errorText(e));
      });
  }, []);

  const upsert = (task) =>
    setTasks((list) => (list.some((t) => t._id === task._id) ? list.map((t) => (t._id === task._id ? task : t)) : [task, ...list]));

  const move = async (id, status) => {
    const task = tasks.find((t) => t._id === id);
    if (!task || task.status === status) return;
    upsert({ ...task, status });
    try {
      upsert((await axios.put(`/api/tasks/${id}/status`, { status })).data);
      setError("");
    } catch (e) {
      upsert(task);
      setError(errorText(e));
    }
  };

  const q = query.trim().toLowerCase();
  const shown = (tasks || []).filter(
    (t) => (!mine || t.assignee === me._id) && `${t.title} ${t.assigneeName || ""} ${t.creatorName || ""}`.toLowerCase().includes(q)
  );
  const current = open && open._id ? tasks?.find((t) => t._id === open._id) || open : open;

  return (
    <Page>
      <section className="content-main">
        <div className="content-header">
          <h2 className="content-title">{client ? "My Requests" : "Task Board"}</h2>
          <div className="toolbar">
            <input type="search" className="form-control" placeholder="Search tasks..." value={query} onChange={(e) => setQuery(e.target.value)} />
            {!client && (
              <label className="check">
                <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Assigned to me
              </label>
            )}
            <button type="button" className="btn btn-primary" onClick={() => setOpen({})}>
              <i className="fas fa-plus"></i> {client ? "New request" : "New task"}
            </button>
          </div>
        </div>
        <p className="hint">Drag a card to another column, or use the status menu on the card. Click a title to see details and comments.</p>
        {error && <div className="alert alert-danger">{error}</div>}
        {!tasks && <p className="empty-note">Loading...</p>}
        {tasks && (
          <div className="board">
            {COLUMNS.map(([key, label]) => {
              const column = shown.filter((t) => t.status === key);
              return (
                <div
                  className={`board-column col-${key}`}
                  key={key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => move(e.dataTransfer.getData("text/plain"), key)}
                >
                  <h5>
                    {label} <span className="count">{column.length}</span>
                  </h5>
                  {column.map((t) => (
                    <article className="task-card" key={t._id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t._id)}>
                      <button type="button" className="task-title" onClick={() => setOpen(t)}>
                        {t.title}
                      </button>
                      <div className="task-badges">
                        <span className={`pill pill-${PRIORITY_TONE[t.priority]}`}>{t.priority}</span>
                        {t.deadline && (
                          <span className={`pill pill-${t.deadline < today && t.status !== "done" ? "danger" : "plain"}`}>
                            <i className="fas fa-calendar-day"></i> {t.deadline}
                          </span>
                        )}
                        {t.comments?.length > 0 && (
                          <span className="pill pill-plain">
                            <i className="fas fa-comment"></i> {t.comments.length}
                          </span>
                        )}
                      </div>
                      <p>
                        <i className="fas fa-user"></i> {t.assigneeName || "Not assigned"}
                      </p>
                      <select className="form-control" aria-label="Status" value={t.status} onChange={(e) => move(t._id, e.target.value)}>
                        {COLUMNS.map(([value]) => (
                          <option value={value} key={value}>
                            {STATUS_NAME[value]}
                          </option>
                        ))}
                      </select>
                    </article>
                  ))}
                  {!column.length && <p className="empty-note">No tasks</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>
      {current && (
        <TaskDialog
          key={current._id || "new"}
          task={current}
          me={me}
          people={people}
          onClose={() => setOpen(null)}
          onSaved={upsert}
          onDeleted={(id) => setTasks((list) => list.filter((t) => t._id !== id))}
        />
      )}
    </Page>
  );
};

export default Tasks;

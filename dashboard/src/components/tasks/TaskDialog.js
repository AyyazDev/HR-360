import React, { useState } from "react";
import axios from "axios";
import { errorText } from "../../api";

const TaskDialog = ({ task, me, people, onClose, onSaved, onDeleted }) => {
  const isNew = !task._id;
  const canEdit = isNew || me.role === "Admin" || task.createdBy === me._id;
  const [form, setForm] = useState({
    title: task.title || "",
    details: task.details || "",
    priority: task.priority || "Medium",
    deadline: task.deadline || "",
    assignee: task.assignee || (isNew && me.role === "Employee" ? me._id : ""),
  });
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (key) => ({ value: form[key], disabled: !canEdit, className: "form-control", onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = isNew ? await axios.post("/api/tasks", form) : await axios.put(`/api/tasks/${task._id}`, form);
      onSaved(data);
      onClose();
    });
  };
  const remove = () => {
    if (!window.confirm("Delete this task?")) return;
    run(async () => {
      await axios.delete(`/api/tasks/${task._id}`);
      onDeleted(task._id);
      onClose();
    });
  };
  const addComment = () =>
    run(async () => {
      onSaved((await axios.post(`/api/tasks/${task._id}/comments`, { text: comment })).data);
      setComment("");
      setError("");
    });

  return (
    <div className="hr-modal" role="dialog" aria-label="Task">
      <form className="hr-dialog wide" onSubmit={save}>
        <h4>{isNew ? (me.role === "Client" ? "New request" : "New task") : "Task details"}</h4>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <label className="form-label">
          Title
          <input {...field("title")} required maxLength="150" />
        </label>
        <label className="form-label">
          Details
          <textarea {...field("details")} rows="3" maxLength="2000" />
        </label>
        <div className="form-row2">
          <label className="form-label">
            Priority
            <select {...field("priority")}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </label>
          <label className="form-label">
            Due date
            <input type="date" {...field("deadline")} min={isNew ? new Intl.DateTimeFormat("en-CA").format(new Date()) : undefined} />
          </label>
        </div>
        {me.role !== "Client" && (
          <label className="form-label">
            Assign to
            <select {...field("assignee")}>
              <option value="">Not assigned</option>
              {people.map((p) => (
                <option value={p._id} key={p._id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </label>
        )}
        {!isNew && (
          <div className="comments">
            <b>Comments</b>
            {(task.comments || []).map((c) => (
              <p key={c._id}>
                <b>{c.name}</b> <small>{new Date(c.at).toLocaleString()}</small>
                <br />
                {c.text}
              </p>
            ))}
            <div className="comment-add">
              <input className="form-control" placeholder="Write a comment..." maxLength="500" value={comment} onChange={(e) => setComment(e.target.value)} />
              <button type="button" className="btn btn-outline-success" disabled={busy || !comment.trim()} onClick={addComment}>
                Post
              </button>
            </div>
          </div>
        )}
        <div className="toolbar end">
          {!isNew && canEdit && (
            <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={remove}>
              <i className="fas fa-trash-alt"></i> Delete
            </button>
          )}
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Close
          </button>
          {canEdit && (
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default TaskDialog;

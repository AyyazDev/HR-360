import React, { useCallback, useEffect, useState } from "react";
import { Calendar, momentLocalizer } from "react-big-calendar";
import moment from "moment";
import axios from "axios";
import { useSelector } from "react-redux";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { errorText } from "../api";
import Page from "../components/layout/Page";

const localizer = momentLocalizer(moment);
const TYPES = { Meeting: "#20ae64", Deadline: "#dc3545", Holiday: "#6f56c9", Other: "#2274c9" };
const local = (date) => moment(date).format("YYYY-MM-DDTHH:mm");
const fromServer = (e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) });

const blank = (day = new Date()) => {
  const start = moment(day).hour(10).minute(0);
  return { title: "", type: "Meeting", details: "", start: local(start), end: local(start.clone().add(1, "hour")) };
};

const TeamCalendar = () => {
  const me = useSelector((state) => state.userLogin.userInfo);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(null);
  const [date, setDate] = useState(new Date());
  const [view, setView] = useState(window.innerWidth < 768 ? "agenda" : "month");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    axios
      .get("/api/events")
      .then((r) => setEvents(r.data.map(fromServer)))
      .catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);

  const canEdit = form && (!form._id || me.role === "Admin" || form.createdBy === me._id);
  const show = (event) => {
    setError("");
    setForm({ ...event, details: event.details || "", type: event.type || "Meeting", start: local(event.start), end: local(event.end) });
  };
  const add = (day) => {
    setError("");
    setForm(blank(day));
  };

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
      setForm(null);
      setError("");
      load();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  const save = (event) => {
    event.preventDefault();
    const { title, type, details, start, end } = form;
    const body = { title, type, details, start: new Date(start).toISOString(), end: new Date(end).toISOString() };
    run(() => (form._id ? axios.put(`/api/events/${form._id}`, body) : axios.post("/api/events", body)));
  };
  const remove = () => {
    if (window.confirm(`Delete "${form.title}"?`)) run(() => axios.delete(`/api/events/${form._id}`));
  };
  const field = (key) => ({ className: "form-control", disabled: !canEdit, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <Page>
      <section className="content-main">
        <div className="content-header">
          <h2 className="content-title">Team Calendar</h2>
          <button type="button" className="btn btn-primary" onClick={() => add()}>
            <i className="fas fa-plus"></i> Add event
          </button>
        </div>
        <ol className="steps">
          <li><b>Add:</b> press “Add event” or click any date.</li>
          <li><b>Edit:</b> click an event, change it and press Save.</li>
          <li><b>Delete:</b> click an event, then press Delete.</li>
        </ol>
        <p className="legend">
          {Object.entries(TYPES).map(([name, color]) => (
            <span key={name}>
              <i style={{ background: color }} /> {name}
            </span>
          ))}
          <small>{me.role === "Admin" ? "You can change every event." : "You can change the events you created."}</small>
        </p>
        {error && !form && <div className="alert alert-danger">{error}</div>}
        <div className="panel calendar-panel">
          <Calendar
            localizer={localizer}
            events={events}
            date={date}
            onNavigate={setDate}
            view={view}
            onView={setView}
            views={["month", "week", "day", "agenda"]}
            selectable
            longPressThreshold={20}
            popup
            onSelectSlot={(slot) => add(slot.start)}
            onSelectEvent={show}
            eventPropGetter={(e) => ({ style: { background: TYPES[e.type] || TYPES.Meeting } })}
          />
        </div>
      </section>

      {form && (
        <div className="hr-modal" role="dialog" aria-label="Event">
          <form className="hr-dialog" onSubmit={save}>
            <h4>{!form._id ? "Add event" : canEdit ? "Edit event" : "Event details"}</h4>
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <label className="form-label">
              Title
              <input {...field("title")} required maxLength="200" autoFocus />
            </label>
            <label className="form-label">
              Type
              <select {...field("type")}>
                {Object.keys(TYPES).filter((t) => t !== "Holiday" || me.role === "Admin" || !canEdit).map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Starts
              <input type="datetime-local" {...field("start")} required />
            </label>
            <label className="form-label">
              Ends
              <input type="datetime-local" {...field("end")} required min={form.start} />
            </label>
            <label className="form-label">
              Details
              <textarea {...field("details")} rows="3" maxLength="1000" />
            </label>
            {form.createdByName && <small>Created by {form.createdByName}</small>}
            <div className="toolbar end">
              {form._id && canEdit && (
                <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={remove}>
                  <i className="fas fa-trash-alt"></i> Delete
                </button>
              )}
              <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>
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
      )}
    </Page>
  );
};

export default TeamCalendar;

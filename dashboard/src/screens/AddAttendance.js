import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { errorText } from "../api";
import { AdminPage, Table, STATUS_LABELS, todayText } from "../components/hr/shared";

const AddAttendance = () => {
  const [date, setDate] = useState(todayText());
  const [rows, setRows] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!date) return;
    let alive = true;
    setRows(null);
    setNotice(null);
    axios
      .get(`/api/attendance/day?date=${date}`)
      .then(({ data }) => alive && setRows(data))
      .catch((e) => alive && (setRows([]), setNotice(["danger", errorText(e)])));
    return () => (alive = false);
  }, [date]);

  const mark = (id, status) => setRows((list) => list.map((r) => (r.employee === id ? { ...r, status } : r)));
  const marked = (rows || []).filter((r) => r.status);

  const save = async () => {
    setSaving(true);
    try {
      await axios.post("/api/attendance", { date, rows: marked.map(({ employee, status }) => ({ employee, status })) });
      setNotice(["success", `Attendance saved for ${marked.length} of ${rows.length} employees.`]);
    } catch (e) {
      setNotice(["danger", errorText(e)]);
    }
    setSaving(false);
  };

  return (
    <AdminPage
      title="Mark Attendance"
      actions={
        <>
          <Link to="/attendance" className="btn btn-outline-secondary">
            <i className="fas fa-arrow-left"></i> Monthly report
          </Link>
          <input type="date" className="form-control" value={date} max={todayText()} onChange={(e) => setDate(e.target.value)} />
          <button type="button" className="btn btn-outline-success" disabled={!rows} onClick={() => setRows((l) => l.map((r) => ({ ...r, status: r.status || "present" })))}>
            Mark rest present
          </button>
          <button type="button" className="btn btn-primary" disabled={!marked.length || saving} onClick={save}>
            <i className="fas fa-save"></i> Save
          </button>
        </>
      }
    >
      {notice && <div className={`alert alert-${notice[0]}`}>{notice[1]}</div>}
      <Table head={["Employee", "Department", "Status"]} empty={!rows ? "Loading..." : !rows.length && "No active employees on this date."}>
        {(rows || []).map((r) => (
          <tr key={r.employee}>
            <td>
              <b>{r.name}</b>
            </td>
            <td>{r.dept}</td>
            <td>
              <div className="segmented">
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <button type="button" key={key} className={r.status === key ? `on on-${key}` : ""} aria-pressed={r.status === key} onClick={() => mark(r.employee, key)}>
                    {label}
                  </button>
                ))}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
};

export default AddAttendance;

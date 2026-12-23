import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { errorText } from "../api";
import { AdminPage, Table, thisMonth } from "../components/hr/shared";
import Pagination, { usePaged } from "../components/common/Pagination";

const Attendance = () => {
  const [month, setMonth] = useState(thisMonth());
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const paged = usePaged(rows || [], 10, month);

  useEffect(() => {
    if (!month) return;
    let alive = true;
    setRows(null);
    axios
      .get(`/api/attendance/summary?month=${month}`)
      .then(({ data }) => alive && (setRows(data), setError("")))
      .catch((e) => alive && (setRows([]), setError(errorText(e))));
    return () => (alive = false);
  }, [month]);

  return (
    <AdminPage
      title="Attendance"
      actions={
        <>
          <input type="month" className="form-control" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
          <Link to="/addattendance" className="btn btn-primary">
            <i className="fas fa-check"></i> Mark attendance
          </Link>
        </>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}
      <Table
        head={["Employee", "Department", "Present", "Late", "Half day", "Leave", "Absent", "Not marked", "Attendance"]}
        empty={!rows ? "Loading..." : !rows.length && "No active employees for this month."}
      >
        {paged.slice.map((r) => {
          const marked = r.present + r.late + r.half + r.leave + r.absent;
          const percent = marked ? Math.round(((r.present + r.late + r.leave + r.half / 2) / marked) * 100) : null;
          return (
            <tr key={r.employee}>
              <td>
                <b>{r.name}</b>
                <small>{r.email}</small>
              </td>
              <td>{r.dept}</td>
              <td>{r.present}</td>
              <td>{r.late}</td>
              <td>{r.half}</td>
              <td>{r.leave}</td>
              <td>{r.absent}</td>
              <td>{r.unmarked}</td>
              <td>{percent === null ? "—" : <span className={`pill pill-${percent >= 90 ? "success" : percent >= 75 ? "warning" : "danger"}`}>{percent}%</span>}</td>
            </tr>
          );
        })}
      </Table>
      <Pagination {...paged} />
    </AdminPage>
  );
};

export default Attendance;

import React, { useEffect, useState } from "react";
import axios from "axios";
import { errorText } from "../api";
import EmpSidebar from "../components/EmpSidebar";
import EmpHeader from "../components/EmpHeader";
import Payslip from "../components/hr/Payslip";
import { Stats, Table, STATUS_LABELS, money, thisMonth } from "../components/hr/shared";

const EmpAttendance = () => {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [slips, setSlips] = useState([]);
  const [view, setView] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!month) return;
    let alive = true;
    setData(null);
    Promise.all([axios.get(`/api/attendance/me?month=${month}`), axios.get("/api/payroll/me")])
      .then(([a, p]) => alive && (setData(a.data), setSlips(p.data), setError("")))
      .catch((e) => alive && setError(errorText(e)));
    return () => (alive = false);
  }, [month]);

  return (
    <>
      <EmpSidebar />
      <main className="main-wrap">
        <EmpHeader />
        <section className="content-main">
          <div className="content-header">
            <h2 className="content-title">My Attendance & Salary</h2>
            <input type="month" className="form-control month-input" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
          </div>
          {error && <div className="alert alert-danger">{error}</div>}
          {data && !data.linked && (
            <div className="alert alert-warning">Your login email is not linked to an employee record. Please ask the admin.</div>
          )}
          {data && (
            <Stats
              items={[
                ["Present", data.counts.present + data.counts.late, "fa-check"],
                ["Absent", data.counts.absent, "fa-times"],
                ["Leave", data.counts.leave, "fa-plane"],
                ["Half days", data.counts.half, "fa-adjust"],
              ]}
            />
          )}
          <Table head={["Date", "Status"]} empty={!data ? !error && "Loading..." : !data.records.length && "Nothing marked for this month."}>
            {data &&
              data.records.map((r) => (
                <tr key={r._id}>
                  <td>{r.date}</td>
                  <td>{STATUS_LABELS[r.status]}</td>
                </tr>
              ))}
          </Table>
          <h4 className="section-title">My payslips</h4>
          <Table head={["Month", "Net pay", "Status", ""]} empty={!slips.length && "No payslips yet."}>
            {slips.map((s) => (
              <tr key={s._id}>
                <td>{s.month}</td>
                <td>{money(s.net)}</td>
                <td>{s.status}</td>
                <td>
                  <button type="button" className="icon-btn" title="Payslip" onClick={() => setView(s)}>
                    <i className="fas fa-file-invoice"></i>
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          {view && <Payslip slip={view} onClose={() => setView(null)} />}
        </section>
      </main>
    </>
  );
};

export default EmpAttendance;

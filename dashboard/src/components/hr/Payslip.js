import React, { useState } from "react";
import { money } from "./shared";

const monthName = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

const Section = ({ title, rows, totalLabel, total }) => (
  <table className="slip-table">
    <thead>
      <tr>
        <th colSpan="2">{title}</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(([label, value]) => (
        <tr key={label}>
          <td>{label}</td>
          <td>{money(value)}</td>
        </tr>
      ))}
    </tbody>
    <tfoot>
      <tr>
        <td>{totalLabel}</td>
        <td>{money(total)}</td>
      </tr>
    </tfoot>
  </table>
);

const Payslip = ({ slip, onClose }) => {
  const earnings = [
    ["Earned salary", slip.earned],
    ["Allowance", slip.allowance],
    ["Bonus", slip.bonus],
  ];
  const deductions = [
    [`Absence (${slip.absent} days, ${slip.half} half days)`, slip.absenceDeduction],
    ["Other deduction", slip.otherDeduction],
  ];
  const sum = (rows) => rows.reduce((total, [, value]) => total + (Number(value) || 0), 0);
  const paid = slip.status === "Paid";
  const status = paid && slip.paidAt ? `Paid on ${new Date(slip.paidAt).toLocaleDateString("en-GB")}` : slip.status;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      // loaded only when somebody actually downloads a slip
      const { downloadPayslip } = await import("./payslipPdf");
      await downloadPayslip(slip, {
        month: monthName(slip.month),
        earnings,
        deductions,
        totalEarnings: sum(earnings),
        totalDeductions: sum(deductions),
        status,
      });
    } catch (e) {
      setError("The PDF could not be created. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div className="hr-modal" role="dialog" aria-label="Payslip">
      <div className="hr-dialog payslip">
        <header className="slip-head">
          <img src="/images/logo.png" alt="HR 360" />
          <div>
            <h4>Salary Slip</h4>
            <span>{monthName(slip.month)}</span>
          </div>
        </header>

        <div className="slip-info">
          {[
            ["Employee", slip.name],
            ["Designation", slip.designation || "—"],
            ["Department", slip.dept],
            ["Monthly salary", money(slip.salary)],
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <b>{value}</b>
            </div>
          ))}
        </div>

        <div className="slip-columns">
          <Section title="Earnings" rows={earnings} totalLabel="Total earnings" total={sum(earnings)} />
          <Section title="Deductions" rows={deductions} totalLabel="Total deductions" total={sum(deductions)} />
        </div>

        <div className="slip-net">
          <div>
            <small>Net pay</small>
            <strong>{money(slip.net)}</strong>
          </div>
          <span className={`pill pill-${paid ? "success" : "warning"}`}>
            {status}
          </span>
        </div>

        <p className="slip-foot">This is a computer-generated slip and does not need a signature.</p>

        {error && <div className="alert alert-danger py-2">{error}</div>}
        <div className="card-actions">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={download}>
            <i className="fas fa-download"></i> Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default Payslip;

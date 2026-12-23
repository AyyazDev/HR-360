import React, { useEffect, useState } from "react";
import axios from "axios";
import { errorText } from "../api";
import { AdminPage, Stats, Table, money, thisMonth } from "../components/hr/shared";
import Payslip from "../components/hr/Payslip";
import Pagination, { usePaged } from "../components/common/Pagination";

const Payroll = () => {
  const [month, setMonth] = useState(thisMonth());
  const [slips, setSlips] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [adjust, setAdjust] = useState(null);
  const [view, setView] = useState(null);
  const paged = usePaged(slips || [], 10, month);

  useEffect(() => {
    if (!month) return;
    let alive = true;
    setSlips(null);
    setNotice(null);
    axios
      .get(`/api/payroll?month=${month}`)
      .then(({ data }) => alive && setSlips(data))
      .catch((e) => alive && (setSlips([]), setNotice(["danger", errorText(e)])));
    return () => (alive = false);
  }, [month]);

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setNotice(["danger", errorText(e)]);
    }
    setBusy(false);
  };
  const replace = (slip) => setSlips((list) => list.map((s) => (s._id === slip._id ? slip : s)));

  const generate = () =>
    run(async () => {
      const { data } = await axios.post("/api/payroll/generate", { month });
      setSlips(data);
      const missing = data.filter((s) => s.status !== "Paid" && s.unmarked > 0).length;
      setNotice(
        missing
          ? ["warning", `Payroll calculated. ${missing} employees have days with no attendance; those days are not deducted.`]
          : ["success", "Payroll calculated from salary and attendance."]
      );
    });

  const pay = (slip) => {
    if (!window.confirm(`Mark ${money(slip.net)} to ${slip.name} as paid? This cannot be changed later.`)) return;
    run(async () => replace((await axios.post(`/api/payroll/${slip._id}/pay`)).data));
  };

  const saveAdjust = (event) => {
    event.preventDefault();
    run(async () => {
      const { allowance, bonus, otherDeduction } = adjust;
      replace((await axios.put(`/api/payroll/${adjust._id}`, { allowance, bonus, otherDeduction })).data);
      setAdjust(null);
    });
  };

  const sum = (filter) => (slips || []).filter(filter).reduce((total, s) => total + s.net, 0);

  return (
    <AdminPage
      title="Payroll"
      actions={
        <>
          <input type="month" className="form-control" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
          <button type="button" className="btn btn-primary" disabled={busy || !month} onClick={generate}>
            <i className="fas fa-calculator"></i> {slips && slips.length ? "Recalculate" : "Generate payroll"}
          </button>
        </>
      }
    >
      {notice && <div className={`alert alert-${notice[0]}`}>{notice[1]}</div>}
      <Stats
        items={[
          ["Total payroll", money(sum(() => true)), "fa-money-bill"],
          ["Paid", money(sum((s) => s.status === "Paid")), "fa-check-circle"],
          ["Pending", money(sum((s) => s.status !== "Paid")), "fa-hourglass-half"],
        ]}
      />
      <Table
        head={["Employee", "Salary", "Absent", "Deductions", "Additions", "Net pay", "Status", "Actions"]}
        empty={!slips ? "Loading..." : !slips.length && "No payroll for this month yet. Click “Generate payroll”."}
      >
        {paged.slice.map((s) => (
          <tr key={s._id}>
            <td>
              <b>{s.name}</b>
              <small>{s.dept}</small>
            </td>
            <td>{money(s.salary)}</td>
            <td>{s.absent + s.half / 2}</td>
            <td>{money(s.absenceDeduction + s.otherDeduction)}</td>
            <td>{money(s.allowance + s.bonus)}</td>
            <td>
              <b>{money(s.net)}</b>
            </td>
            <td>
              <span className={`pill pill-${s.status === "Paid" ? "success" : "warning"}`}>{s.status}</span>
            </td>
            <td>
              <div className="row-actions">
                <button type="button" className="icon-btn" title="Payslip" onClick={() => setView(s)}>
                  <i className="fas fa-file-invoice"></i>
                </button>
                {s.status !== "Paid" && (
                  <>
                    <button type="button" className="icon-btn" title="Allowance, bonus, deduction" onClick={() => setAdjust({ ...s })}>
                      <i className="fas fa-pen"></i>
                    </button>
                    <button type="button" className="icon-btn success" title="Mark as paid" disabled={busy} onClick={() => pay(s)}>
                      <i className="fas fa-check"></i>
                    </button>
                  </>
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      <Pagination {...paged} />

      {adjust && (
        <div className="hr-modal" role="dialog" aria-label="Adjust salary">
          <form className="hr-dialog" onSubmit={saveAdjust}>
            <h4>Adjust salary — {adjust.name}</h4>
            {[
              ["allowance", "Allowance"],
              ["bonus", "Bonus"],
              ["otherDeduction", "Other deduction (tax, advance, loan)"],
            ].map(([key, label]) => (
              <label className="form-label" key={key}>
                {label}
                <input type="number" min="0" className="form-control" value={adjust[key]} onChange={(e) => setAdjust({ ...adjust, [key]: e.target.value })} />
              </label>
            ))}
            <div className="card-actions">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setAdjust(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save
              </button>
            </div>
          </form>
        </div>
      )}
      {view && <Payslip slip={view} onClose={() => setView(null)} />}
    </AdminPage>
  );
};

export default Payroll;

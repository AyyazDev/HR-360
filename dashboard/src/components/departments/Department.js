import React from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { deleteDepartment } from "../../Redux/Actions/DepartmentActions";
import { Table, money } from "../hr/shared";
import Pagination, { usePaged } from "../common/Pagination";

const Budget = ({ cost = 0, budget = 0 }) => {
  if (!budget) return <span>{money(cost)}</span>;
  const used = Math.round((cost / budget) * 100);
  return (
    <div className={`budget${used > 100 ? " over" : ""}`}>
      {money(cost)}
      <div>
        <i style={{ width: `${Math.min(used, 100)}%` }} />
      </div>
      <small>
        {used}% of {money(budget)}
      </small>
    </div>
  );
};

const Department = ({ departments }) => {
  const dispatch = useDispatch();
  const paged = usePaged(departments, 10);

  const deleteHandler = (department) => {
    if (window.confirm(`Delete the ${department.name} department?`)) dispatch(deleteDepartment(department._id));
  };

  return (
    <>
      <Table
        head={["Department", "Head", "Team", "Salary cost / budget", "Hiring", "Projects", "Actions"]}
        empty={!departments.length && "No departments found."}
      >
        {paged.slice.map((department) => (
          <tr key={department._id}>
            <td>
              <b>{department.name}</b>
              {department.description && <small className="cell-note">{department.description}</small>}
            </td>
            <td>{department.head}</td>
            <td>{department.employeeCount}</td>
            <td>
              <Budget cost={department.salaryCost} budget={department.monthlyBudget} />
            </td>
            <td>
              <span className={`pill pill-${department.openPositions ? "warning" : "success"}`}>
                {department.openPositions ? `${department.openPositions} open` : "Full"}
              </span>
            </td>
            <td>
              {department.activeProjects || 0} active
              <small className="cell-note">{department.projectsDone || 0} completed</small>
            </td>
            <td>
              <div className="row-actions">
                <Link to={`/department/${department._id}/edit`} className="icon-btn success" title="Edit">
                  <i className="fas fa-pen"></i>
                </Link>
                <button type="button" className="icon-btn danger" title="Delete" onClick={() => deleteHandler(department)}>
                  <i className="fas fa-trash-alt"></i>
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      <Pagination {...paged} />
    </>
  );
};

export default Department;

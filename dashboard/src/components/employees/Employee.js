import React from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { deleteEmployee } from "../../Redux/Actions/EmployeeActions";

const Employee = ({ employee }) => {
  const dispatch = useDispatch();

  const deletehandler = (id) => {
    if (window.confirm(`Delete ${employee.name}?`)) {
      dispatch(deleteEmployee(id));
    }
  };

  return (
    <article className="person-card">
      {employee.image ? (
        <img src={employee.image} alt={employee.name} />
      ) : (
        <div className="person-initials">{employee.name.slice(0, 2).toUpperCase()}</div>
      )}
      <div className="person-body">
        <h3>{employee.name}</h3>
        {employee.status === "Inactive" && <span><span className="pill pill-danger">Inactive</span></span>}
        <span><span className="pill pill-success">{employee.designation || "—"}</span></span>
        <p><i className="fas fa-envelope"></i> {employee.email}</p>
        <p><i className="fas fa-building"></i> {employee.dept}</p>
        <p><i className="fas fa-briefcase"></i> Experience: {employee.experience}</p>
        <p><i className="fas fa-money-bill"></i> Rs. {Number(employee.salary || 0).toLocaleString()}</p>
        <div className="card-actions">
          <Link to={`/employee/${employee._id}/edit`} className="btn btn-outline-success">
            <i className="fas fa-pen"></i> Edit
          </Link>
          <button type="button" className="btn btn-outline-danger" onClick={() => deletehandler(employee._id)}>
            <i className="fas fa-trash-alt"></i> Delete
          </button>
        </div>
      </div>
    </article>
  );
};

export default Employee;

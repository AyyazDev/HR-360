import React from "react";

const PrintComponent = React.forwardRef(({ employees }, ref) => {
  return (
    <div ref={ref}>
      <h1>Print Component</h1>
      <table>
        <thead>
          <tr>
            <th>Employee Name</th>
            <th>Employee Email</th>
            <th>Department</th>
            <th>Designation</th>
            <th>Pay</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>{employee.name}</td>
              <td>{employee.email}</td>
              <td>{employee.dept}</td>
              <td>{employee.designation}</td>
              <td>{employee.salary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

export default PrintComponent;
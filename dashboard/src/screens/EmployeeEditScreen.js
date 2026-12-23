import React from "react";
import Sidebar from "./../components/sidebar";
import Header from "./../components/Header";
import EditEmployeeMain from "./../components/employees/EditEmployeeMain";

const EmployeeEditScreen = ({ match }) => {
  const employeeId = match.params.id;
  return (
    <>
      <Sidebar />
      <main className="main-wrap">
        <Header />
        <EditEmployeeMain employeeId={employeeId} />
      </main>
    </>
  );
};
export default EmployeeEditScreen;

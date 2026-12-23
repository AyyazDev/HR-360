import React from "react";
import Sidebar from "../components/sidebar";
import Header from "../components/Header";
import MainEmployees from "../components/employees/MainEmployees";

const EmployeeScreen = () => {
  return (
    <>
      <Sidebar />
      <main className="main-wrap">
        <Header />
        <MainEmployees />
      </main>
    </>
  );
};

export default EmployeeScreen;

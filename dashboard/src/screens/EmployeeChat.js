import React from "react";
import Header from "../components/EmpHeader";
import Sidebar from "../components/EmpSidebar";
import Chat from "../components/chat/Chat";

const EmployeeChat = () => (
  <>
    <Sidebar />
    <main className="main-wrap">
      <Header />
      <Chat />
    </main>
  </>
);

export default EmployeeChat;

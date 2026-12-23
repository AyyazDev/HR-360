import React from "react";
import Header from "../components/Header";
import Sidebar from "../components/sidebar";
import Chat from "../components/chat/Chat";

const AdminChat = () => (
  <>
    <Sidebar />
    <main className="main-wrap">
      <Header />
      <Chat />
    </main>
  </>
);

export default AdminChat;

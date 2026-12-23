import React from "react";
import Header from "../components/ClientHeader";
import Sidebar from "../components/ClientSidebar";
import Chat from "../components/chat/Chat";

const ClientChat = () => (
  <>
    <Sidebar />
    <main className="main-wrap">
      <Header />
      <Chat />
    </main>
  </>
);

export default ClientChat;

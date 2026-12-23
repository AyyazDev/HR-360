import React from "react";
import Sidebar from "./Sidebar";
import Header from "../Header";

const Page = ({ children }) => (
  <>
    <Sidebar />
    <main className="main-wrap">
      <Header />
      {children}
    </main>
  </>
);

export default Page;

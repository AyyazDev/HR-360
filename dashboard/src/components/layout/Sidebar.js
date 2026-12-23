import React from "react";
import { Link, NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import UnreadBadge from "../chat/UnreadBadge";

export const MENUS = {
  Admin: [
    ["/", "Dashboard", "fa-home"],
    ["/departments", "Department", "fa-building"],
    ["/employees", "People", "fa-user"],
    ["/addemployee", "Add Person/Account", "fa-user-plus"],
    ["/tasks", "Tasks", "fa-tasks"],
    ["/payroll", "Payroll", "fa-money-bill"],
    ["/attendance", "Attendance", "fa-clipboard-check"],
    ["/chat", "Chat", "fa-comment"],
    ["/calendar", "Team Calendar", "fa-calendar"],
  ],
  Employee: [
    ["/emp", "Dashboard", "fa-home"],
    ["/tasks", "My Tasks", "fa-tasks"],
    ["/empattendance", "Attendance & Salary", "fa-clipboard-check"],
    ["/empchat", "Chat", "fa-comment"],
    ["/empcalendar", "Team Calendar", "fa-calendar"],
  ],
  Client: [
    ["/client", "Dashboard", "fa-home"],
    ["/tasks", "My Requests", "fa-tasks"],
    ["/clientchat", "Chat", "fa-comment"],
  ],
};

const Sidebar = () => {
  const role = useSelector((state) => state.userLogin.userInfo?.role);
  const menu = MENUS[role] || [];
  return (
    <div>
      <aside className="navbar-aside" id="offcanvas_aside">
        <div className="aside-top">
          <Link to={menu[0]?.[0] || "/login"} className="brand-wrap">
            <img src="/images/logo.png" className="logo" alt="HR 360" />
          </Link>
          <button className="btn btn-icon btn-aside-minimize" aria-label="Toggle menu">
            <i className="text-muted fas fa-stream"></i>
          </button>
        </div>
        <nav>
          <ul className="menu-aside">
            {menu.map(([to, label, icon]) => (
              <li className="menu-item" key={to}>
                <NavLink activeClassName="active" className="menu-link" to={to} exact>
                  <i className={`icon fas ${icon}`}></i>
                  <span className="text">{label}</span>
                  {label === "Chat" && <UnreadBadge />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
};

export default Sidebar;

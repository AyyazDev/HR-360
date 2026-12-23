import { useEffect, useRef } from "react";
import { useHistory } from "react-router-dom";
import { useSelector } from "react-redux";

// Press G, then a letter, to jump to a screen.
export const SHORTCUTS = {
  Admin: { d: ["/", "Dashboard"], t: ["/tasks", "Tasks"], c: ["/chat", "Chat"], e: ["/calendar", "Calendar"], p: ["/profile", "Profile"] },
  Employee: { d: ["/emp", "Dashboard"], t: ["/tasks", "My tasks"], a: ["/empattendance", "Attendance"], c: ["/empchat", "Chat"], e: ["/empcalendar", "Calendar"], p: ["/profile", "Profile"] },
  Client: { d: ["/client", "Dashboard"], t: ["/tasks", "My requests"], c: ["/clientchat", "Chat"], p: ["/profile", "Profile"] },
};

const Shortcuts = () => {
  const history = useHistory();
  const role = useSelector((state) => state.userLogin.userInfo?.role);
  const waiting = useRef(0);

  useEffect(() => {
    const onKey = (event) => {
      const el = event.target;
      if (event.ctrlKey || event.metaKey || event.altKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const key = event.key.toLowerCase();
      if (key === "g") {
        waiting.current = Date.now();
        return;
      }
      const target = SHORTCUTS[role]?.[key];
      if (target && Date.now() - waiting.current < 1500) history.push(target[0]);
      waiting.current = 0;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history, role]);

  return null;
};

export default Shortcuts;

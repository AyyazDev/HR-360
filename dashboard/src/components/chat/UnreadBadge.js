import React, { useEffect, useState } from "react";
import axios from "axios";

const UnreadBadge = () => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      axios.get("/api/chat/unread").then(({ data }) => alive && setCount(data.count)).catch(() => {});
    };
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener("chat-read", load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("chat-read", load);
    };
  }, []);
  return count ? <span className="unread-badge">{count > 99 ? "99+" : count}</span> : null;
};

export default UnreadBadge;

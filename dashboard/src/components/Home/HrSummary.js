import React, { useEffect, useState } from "react";
import axios from "axios";
import { Stats, money, todayText, thisMonth } from "../hr/shared";

const HrSummary = () => {
  // the cards are drawn straight away; numbers appear when they arrive
  const [items, setItems] = useState([
    ["Active employees", "…", "fa-users"],
    ["Present today", "…", "fa-user-check"],
    ["Absent / leave today", "…", "fa-user-times"],
    ["Salary pending this month", "…", "fa-money-bill"],
  ]);

  useEffect(() => {
    Promise.all([axios.get(`/api/attendance/day?date=${todayText()}`), axios.get(`/api/payroll?month=${thisMonth()}`)])
      .then(([day, pay]) => {
        const count = (...statuses) => day.data.filter((r) => statuses.includes(r.status)).length;
        setItems([
          ["Active employees", day.data.length, "fa-users"],
          ["Present today", count("present", "late", "half"), "fa-user-check"],
          ["Absent / leave today", count("absent", "leave"), "fa-user-times"],
          ["Salary pending this month", money(pay.data.filter((s) => s.status !== "Paid").reduce((t, s) => t + s.net, 0)), "fa-money-bill"],
        ]);
      })
      .catch(() => {});
  }, []);

  return <Stats items={items} />;
};

export default HrSummary;

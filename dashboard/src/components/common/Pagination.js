import React, { useEffect, useState } from "react";

// Splits a list into pages; goes back to page 1 when resetKey changes.
export const usePaged = (items, size, resetKey = "") => {
  const [page, setPage] = useState(1);
  const pages = Math.max(Math.ceil(items.length / size), 1);
  const current = Math.min(page, pages);
  useEffect(() => setPage(1), [resetKey]);
  return { slice: items.slice((current - 1) * size, current * size), page: current, pages, setPage, total: items.length, size };
};

const numbers = (page, pages) => {
  const wanted = [1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages);
  const list = [...new Set(wanted)].sort((a, b) => a - b);
  return list.reduce((out, n, i) => (i && n - list[i - 1] > 1 ? [...out, `gap${n}`, n] : [...out, n]), []);
};

const Pagination = ({ page, pages, setPage, total, size }) => {
  if (!total) return null;
  const button = (label, target, disabled, active) => (
    <li key={label} className={`page-item${disabled ? " disabled" : ""}${active ? " active" : ""}`}>
      <button type="button" className="page-link" disabled={disabled} onClick={() => setPage(target)}>
        {label}
      </button>
    </li>
  );
  return (
    <nav className="pager" aria-label="Page navigation">
      <span className="pager-info">
        Showing {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </span>
      {pages > 1 && (
        <ul className="pagination mb-0">
          {button("Previous", page - 1, page === 1)}
          {numbers(page, pages).map((n) =>
            typeof n === "number" ? button(n, n, false, n === page) : button("…", page, true)
          )}
          {button("Next", page + 1, page === pages)}
        </ul>
      )}
    </nav>
  );
};

export default Pagination;

import React from "react";

// Same card as the dashboard charts have always had: title above a white, softly shadowed panel.
const ChartCard = ({ title, subtitle, empty, children }) => (
  <div className="col-xl-6 col-lg-12">
    <div className="card mb-4 shadow-sm">
      <article className="card-body">
        <h5 className="card-title">{title}</h5>
        <div className="chart-box">
          <p className="chart-sub">{subtitle}</p>
          {empty ? <p className="empty-note">No data yet.</p> : children}
        </div>
      </article>
    </div>
  </div>
);

export default ChartCard;

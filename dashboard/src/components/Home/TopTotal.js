import React from "react";

const TopTotal = (props) => {
  const { departments, tasks } = props;
  const openTasks = tasks ? tasks.counts.todo + tasks.counts.progress + tasks.counts.review : "—";

  let openPositions = 0;
  let totalProjectDone = 0;
  (departments || []).forEach((department) => {
    openPositions += department.openPositions || 0;
    totalProjectDone += department.projectsDone || 0;
  });

  return (
    <div className="row">
      <div className="col-lg-4">
        <div className="card card-body mb-4 shadow-sm">
          <article className="icontext">
            <span className="icon icon-sm rounded-circle alert-success">
              <i className="fas fa-tasks" style={{ color: "#20AE64" }}></i>
            </span>
            <div className="text">
              <h6 className="mb-1">Open Tasks</h6>
              <span>{openTasks}</span>
            </div>
          </article>
        </div>
      </div>
      <div className="col-lg-4">
        <div className="card card-body mb-4 shadow-sm">
          <article className="icontext">
            <span className="icon icon-sm rounded-circle alert-warning">
              <i className="fas fa-user-plus" style={{ color: "#eeb406" }}></i>
            </span>
            <div className="text">
              <h6 className="mb-1">Open Positions</h6>
              <span>{openPositions}</span>
            </div>
          </article>
        </div>
      </div>
      <div className="col-lg-4">
        <div className="card card-body mb-4 shadow-sm">
          <article className="icontext">
            <span className="icon icon-sm rounded-circle alert-primary">
              <i className="fas fa-solid fa-laptop-code" style={{ color: "#196EE6" }}></i>
            </span>
            <div className="text">
              <h6 className="mb-1">Total Projects Done</h6>
              <span>{totalProjectDone}</span>
            </div>
          </article>
        </div>
      </div>

    </div>
  );
};

export default TopTotal;

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Department from "./Department";
import { useDispatch, useSelector } from "react-redux";
import { listDepartments } from "../../Redux/Actions/DepartmentActions";
import Loading from "../LoadingError/Loading";
import Message from "../LoadingError/Error";

const MainDepartments = () => {
  const dispatch = useDispatch();

  const departmentList = useSelector((state) => state.departmentList);
  const { loading, error, departments } = departmentList;

  const departmentDelete = useSelector((state) => state.departmentDelete);
  const { error: errorDelete, success: successDelete } = departmentDelete;

  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    dispatch(listDepartments());
  }, [dispatch, successDelete]);

  // Filter departments based on search query
  const filteredDepartments = departments.filter((department) =>
    department.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section className="content-main">
      <div className="content-header">
        <h2 className="content-title">Department Management</h2>
        <div>
          <Link to="/adddepartment" className="btn btn-primary">
            <i className="fas fa-plus"></i> Create new
          </Link>
        </div>
      </div>

      <div className="card mb-4 shadow-sm">
        <header className="card-header bg-white">
          <div className="row gx-3 py-3">
            <div className="col-lg-4 col-md-6 me-auto">
              <input
                type="search"
                placeholder="Search..."
                className="form-control p-2"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        <div className="card-body">
          {errorDelete && <Message variant="alert-danger">{errorDelete}</Message>}
          <div>
            {loading ? (
              <Loading />
            ) : error ? (
              <Message variant="alert-danger">{error}</Message>
            ) : (
              <Department departments={filteredDepartments} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MainDepartments;

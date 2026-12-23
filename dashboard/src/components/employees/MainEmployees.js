import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Employee from "./Employee";
import ClientList from "./ClientList";
import Pagination, { usePaged } from "../common/Pagination";
import { useDispatch, useSelector } from "react-redux";
import { listEmployees } from "../../Redux/Actions/EmployeeActions";
import Loading from "../LoadingError/Loading";
import Message from "../LoadingError/Error";

const MainEmployees = () => {
  const dispatch = useDispatch();

  const employeeList = useSelector((state) => state.employeeList);
  const { loading, error, employees } = employeeList;

  const employeeDelete = useSelector((state) => state.employeeDelete);
  const { error: errorDelete, success: successDelete } = employeeDelete;

  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    dispatch(listEmployees());
  }, [dispatch, successDelete]);

  const q = searchQuery.trim().toLowerCase();
  const paged = usePaged(
    (employees || []).filter((employee) => employee.name.toLowerCase().includes(q)),
    8,
    q
  );

  return (
    <section className="content-main">
      <div className="content-header">
        <h2 className="content-title">People Management</h2>
        <div>
          <Link to="/addemployee" className="btn btn-primary">
            Add person/account
          </Link>
        </div>
      </div>

      <div className="card mb-4 shadow-sm">
        <header className="card-header bg-white ">
          <div className="row gx-3 py-3">
            <div className="col-lg-4 col-md-6 me-auto ">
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
          {errorDelete && (
            <Message variant="alert-danger">{errorDelete}</Message>
          )}
          {loading ? (
            <Loading />
          ) : error ? (
            <Message variant="alert-danger">{error}</Message>
          ) : (
            <div className="card-grid">
              {paged.slice.map((employee) => (
                <Employee employee={employee} key={employee._id} />
              ))}
            </div>
          )}
          <Pagination {...paged} />
        </div>
      </div>
      <ClientList query={q} />
    </section>
  );
};

export default MainEmployees;

import React, { lazy, Suspense, useEffect } from "react";
import Loading from "./components/LoadingError/Loading";
import "./App.css";
import "./responsive.css";
import "react-toastify/dist/ReactToastify.css";
import "./theme.css";
import { BrowserRouter as Router, Switch, Route } from "react-router-dom";
import Login from "./screens/LoginScreen";
import PrivateRouter from "./PrivateRouter";
import Shortcuts from "./components/layout/Shortcuts";
import { useDispatch, useSelector } from "react-redux";
import { listEmployees } from "./Redux/Actions/EmployeeActions";
import { listDepartments } from "./Redux/Actions/DepartmentActions";

// Screens are downloaded only when they are opened, so login loads fast.
const HomeScreen = lazy(() => import("./screens/HomeScreen"));
const EmployeeScreen = lazy(() => import("./screens/EmployeeScreen"));
const DepartmentScreen = lazy(() => import("./screens/DepartmentScreen"));
const AddEmployee = lazy(() => import("./screens/AddEmployee"));
const AddDepartment = lazy(() => import("./screens/AddDepartment"));
const Attendance = lazy(() => import("./screens/Attendance"));
const AddAttendance = lazy(() => import("./screens/AddAttendance"));
const Tasks = lazy(() => import("./screens/Tasks"));
const Profile = lazy(() => import("./screens/Profile"));
const Payroll = lazy(() => import("./screens/Payroll"));
const Calendar1 = lazy(() => import("./screens/Calendar"));
const AdminChat = lazy(() => import("./screens/AdminChat"));
const EmployeeEditScreen = lazy(() => import("./screens/EmployeeEditScreen"));
const DepartmentEditScreen = lazy(() => import("./screens/DepartmentEditScreen"));
const NotFound = lazy(() => import("./screens/NotFound"));
const EmpHomeScreen = lazy(() => import("./screens/EmpHomeScreen"));
const EmpAttendance = lazy(() => import("./screens/EmpAttendance"));
const EmployeeChat = lazy(() => import("./screens/EmployeeChat"));
const EmpCalendar1 = lazy(() => import("./screens/EmpCalendar"));
const ClientHomeScreen = lazy(() => import("./screens/ClientHomeScreen"));
const ClientChat = lazy(() => import("./screens/ClientChat"));

function App() {
  const dispatch = useDispatch();
  const userLogin = useSelector((state) => state.userLogin);
  const { userInfo } = userLogin;

  useEffect(() => {
    if (!userInfo) return;
    // Only ask for the data this role is allowed to see.
    const { role } = userInfo;
    if (role === "Admin") dispatch(listEmployees());
    if (role === "Admin") dispatch(listDepartments());
  }, [dispatch, userInfo]);

  return (
    <>
      <Router>
        <Shortcuts />
        <Suspense fallback={<Loading />}>
        <Switch>
          {/* Admin routes */}
          <PrivateRouter path="/" component={HomeScreen} exact roles={["Admin"]} />
          <PrivateRouter path="/employees" component={EmployeeScreen} roles={["Admin"]} />
          <PrivateRouter path="/departments" component={DepartmentScreen} roles={["Admin"]} />
          <PrivateRouter path="/addemployee" component={AddEmployee} roles={["Admin"]} />
          <PrivateRouter path="/adddepartment" component={AddDepartment} roles={["Admin"]} />
          <PrivateRouter path="/payroll" component={Payroll} roles={["Admin"]} />
          <PrivateRouter path="/chat" component={AdminChat} roles={["Admin"]} />
          <PrivateRouter path="/addattendance" component={AddAttendance} roles={["Admin"]} />
          <PrivateRouter path="/attendance" component={Attendance} roles={["Admin"]} />
          <PrivateRouter path="/calendar" component={Calendar1} roles={["Admin"]} />
          <PrivateRouter path="/employee/:id/edit" component={EmployeeEditScreen} roles={["Admin"]} />
          <PrivateRouter path="/department/:id/edit" component={DepartmentEditScreen} roles={["Admin"]} />

          {/* Shared by every role */}
          <PrivateRouter path="/tasks" component={Tasks} roles={["Admin", "Employee", "Client"]} />
          <PrivateRouter path="/profile" component={Profile} roles={["Admin", "Employee", "Client"]} />

          {/* Client routes */}
          <PrivateRouter path="/client" component={ClientHomeScreen} exact roles={["Client"]} />
          <PrivateRouter path="/clientchat" component={ClientChat} roles={["Client"]} />
          {/* Employee routes */}
          <PrivateRouter path="/emp" component={EmpHomeScreen} exact roles={"Employee"} />
          <PrivateRouter path="/empattendance" component={EmpAttendance} roles={["Employee"]} />
          <PrivateRouter path="/empchat" component={EmployeeChat} roles={["Employee"]} />
          <PrivateRouter path="/empcalendar" component={EmpCalendar1} roles={["Employee"]} />

          {/* Public routes */}
          <Route path="/login" component={Login} />
          <PrivateRouter path="*" component={NotFound} />
        </Switch>
        </Suspense>
      </Router>
    </>
  );
}

export default App;

import { legacy_createStore as createStore, combineReducers, applyMiddleware } from "redux";
import { thunk } from "redux-thunk";
import { composeWithDevTools } from "@redux-devtools/extension";
import { userListReducer, userLoginReducer } from "./Reducers/userReducers";
import {
  employeeCreateReducer,
  employeeDeleteReducer,
  employeeEditReducer,
  employeeListReducer,
  employeeUpdateReducer,
} from "./Reducers/EmployeeReducers";
import {
  departmentCreateReducer,
  departmentDeleteReducer,
  departmentEditReducer,
  departmentListReducer,
  departmentUpdateReducer,
} from "./Reducers/DepartmentReducers";

const reducer = combineReducers({

  userLogin: userLoginReducer,
  userList: userListReducer,
  employeeList: employeeListReducer,
  employeeDelete: employeeDeleteReducer,
  employeeCreate: employeeCreateReducer,
  employeeEdit: employeeEditReducer,
  employeeUpdate: employeeUpdateReducer,
  
  departmentList: departmentListReducer,
  departmentDelete: departmentDeleteReducer,
  departmentCreate: departmentCreateReducer,
  departmentEdit: departmentEditReducer,
  departmentUpdate: departmentUpdateReducer,
});


// login
const userInfoFromLocalStorage = localStorage.getItem("userInfo")
  ? JSON.parse(localStorage.getItem("userInfo"))
  : null;

const initialState = {
  userLogin: { userInfo: userInfoFromLocalStorage },
};

const middleware = [thunk];

const store = createStore(
  reducer,
  initialState,
  composeWithDevTools(applyMiddleware(...middleware))
);

export default store;
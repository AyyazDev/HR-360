import {
  DEPARTMENT_DELETE_FAIL,
  DEPARTMENT_DELETE_REQUEST,
  DEPARTMENT_DELETE_SUCCESS,
  DEPARTMENT_EDIT_FAIL,
  DEPARTMENT_EDIT_REQUEST,
  DEPARTMENT_EDIT_SUCCESS,
  DEPARTMENT_LIST_FAIL,
  DEPARTMENT_LIST_REQUEST,
  DEPARTMENT_LIST_SUCCESS,
  DEPARTMENT_UPDATE_FAIL,
  DEPARTMENT_UPDATE_REQUEST,
  DEPARTMENT_UPDATE_SUCCESS,
} from "../Constants/DepartmentConstants";
import axios from "axios";
import { logout } from "./userActions";

export const listDepartments = () => async (dispatch, getState) => {
  try {
    dispatch({ type: DEPARTMENT_LIST_REQUEST });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.get(`/api/departments/all`, config);

    dispatch({ type: DEPARTMENT_LIST_SUCCESS, payload: data });
  } catch (error) {
    const message =
      error.response && error.response.data.message
        ? error.response.data.message
        : error.message;
    if (message === "Not authorized, token failed") {
      dispatch(logout());
    }
    dispatch({
      type: DEPARTMENT_LIST_FAIL,
      payload: message,
    });
  }
};

// DELETE DEPARTMENT
export const deleteDepartment = (id) => async (dispatch, getState) => {
  try {
    dispatch({ type: DEPARTMENT_DELETE_REQUEST });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    await axios.delete(`/api/departments/${id}`, config);

    dispatch({ type: DEPARTMENT_DELETE_SUCCESS });
  } catch (error) {
    const message =
      error.response && error.response.data.message
        ? error.response.data.message
        : error.message;
    if (message === "Not authorized, token failed") {
      dispatch(logout());
    }
    dispatch({
      type: DEPARTMENT_DELETE_FAIL,
      payload: message,
    });
  }
};


// EDIT DEPARTMENT
export const editDepartment = (id) => async (dispatch) => {
  try {
    dispatch({ type: DEPARTMENT_EDIT_REQUEST });
    const { data } = await axios.get(`/api/departments/${id}`);
    dispatch({ type: DEPARTMENT_EDIT_SUCCESS, payload: data });
  } catch (error) {
    const message =
      error.response && error.response.data.message
        ? error.response.data.message
        : error.message;
    if (message === "Not authorized, token failed") {
      dispatch(logout());
    }
    dispatch({
      type: DEPARTMENT_EDIT_FAIL,
      payload: message,
    });
  }
};

// UPDATE DEPARTMENT
export const updateDepartment = (department) => async (dispatch, getState) => {
  try {
    dispatch({ type: DEPARTMENT_UPDATE_REQUEST });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.put(
      `/api/departments/${department._id}`,
      department,
      config
    );

    dispatch({ type: DEPARTMENT_UPDATE_SUCCESS, payload: data });
    dispatch({ type: DEPARTMENT_EDIT_SUCCESS, payload: data });
  } catch (error) {
    const message =
      error.response && error.response.data.message
        ? error.response.data.message
        : error.message;
    if (message === "Not authorized, token failed") {
      dispatch(logout());
    }
    dispatch({
      type: DEPARTMENT_UPDATE_FAIL,
      payload: message,
    });
  }
};

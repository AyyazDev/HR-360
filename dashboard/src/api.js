import axios from "axios";

const storedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("userInfo"));
  } catch {
    return null;
  }
};

// Send the login token with every API call.
axios.interceptors.request.use((config) => {
  const user = storedUser();
  if (user && user.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

// An expired or invalid session goes back to the login screen.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = error.config && error.config.url.endsWith("/login");
    if (error.response && error.response.status === 401 && !isLogin) {
      localStorage.removeItem("userInfo");
      localStorage.removeItem("registerInfo");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export const errorText = (error) =>
  (error.response && error.response.data && error.response.data.message) || error.message;

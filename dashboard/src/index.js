import React from "react";
import { createRoot } from "react-dom/client";
import "./api";
import App from "./App";
import { Provider } from "react-redux";
import store from "./Redux/store";

// StrictMode left off, as before the upgrade.
createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <App />
  </Provider>
);

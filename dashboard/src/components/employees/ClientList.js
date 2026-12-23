import React, { useEffect, useState } from "react";
import axios from "axios";
import { errorText } from "../../api";

const ClientList = ({ query }) => {
  const [clients, setClients] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get("/api/users")
      .then(({ data }) => setClients(data.filter((u) => u.role === "Client")))
      .catch((e) => setError(errorText(e)));
  }, []);

  const remove = async (client) => {
    if (!window.confirm(`Remove the client ${client.name}?`)) return;
    try {
      await axios.delete(`/api/users/${client._id}`);
      setClients((old) => old.filter((c) => c._id !== client._id));
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  };

  const shown = clients.filter((c) => c.name.toLowerCase().includes(query));

  return (
    <div className="card card-body mb-4 shadow-sm">
      <h5 className="card-title">Clients</h5>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {!shown.length && <p className="empty-note">No clients found.</p>}
      <ul className="client-list">
        {shown.map((c) => (
          <li key={c._id}>
            <span>
              <b>{c.name}</b>
              <small>{[c.email, c.phone].filter(Boolean).join(" · ")}</small>
            </span>
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(c)}>
              <i className="fas fa-trash-alt"></i> Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ClientList;

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { errorText } from "../../api";

// Add/edit form. fields: {name, label, type, options, suggestions, required, ...inputProps}
const RecordForm = ({ title, url, id, back, fields, initial }) => {
  const [values, setValues] = useState(initial);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    axios
      .get(`${url}/${id}`)
      .then(({ data }) => setValues((old) => Object.fromEntries(Object.keys(old).map((k) => [k, data[k] ?? old[k]]))))
      .catch((e) => setNotice(["danger", errorText(e)]));
  }, [url, id]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (id) await axios.put(`${url}/${id}`, values);
      else {
        await axios.post(typeof url === "function" ? url(values) : url, values);
        setValues(initial);
      }
      setNotice(["success", id ? "Changes saved." : "Added successfully."]);
    } catch (e) {
      setNotice(["danger", errorText(e)]);
    }
    setBusy(false);
  };

  const shown = typeof fields === "function" ? fields(values) : fields;

  return (
    <section className="content-main form-page">
      <form onSubmit={submit}>
        <div className="content-header">
          <h2 className="content-title">{title}</h2>
          <div className="toolbar">
            <Link to={back} className="btn btn-outline-secondary">
              <i className="fas fa-arrow-left"></i> Back
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <i className="fas fa-save"></i> Save
            </button>
          </div>
        </div>
        {notice && <div className={`alert alert-${notice[0]}`}>{notice[1]}</div>}
        <div className="card card-body form-grid">
          {shown.map(({ name, label, options, suggestions, ...input }) => {
            const props = {
              ...input,
              id: name,
              className: "form-control",
              value: values[name],
              onChange: (e) => setValues({ ...values, [name]: e.target.value }),
            };
            return (
              <label className="form-label" key={name} htmlFor={name}>
                {label}
                {options ? (
                  <select {...props}>
                    <option value="">Select...</option>
                    {[...new Set([...options, values[name]].filter(Boolean))].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input {...props} list={suggestions ? `${name}-list` : undefined} />
                )}
                {suggestions && (
                  <datalist id={`${name}-list`}>
                    {suggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                )}
              </label>
            );
          })}
        </div>
      </form>
    </section>
  );
};

export default RecordForm;

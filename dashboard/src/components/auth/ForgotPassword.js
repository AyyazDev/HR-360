import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { errorText } from "../../api";

const ReCAPTCHA = lazy(() => import("react-google-recaptcha"));
const LIFETIME = 300; // seconds, same as the server

const ForgotPassword = ({ siteKey, startEmail, onBack, onDone }) => {
  const [email, setEmail] = useState(startEmail);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const captchaRef = useRef(null);

  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const run = async (work) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  const sendCode = (event) => {
    event.preventDefault();
    if (!captcha) return setError("Please tick the reCAPTCHA box first.");
    run(async () => {
      try {
        await axios.post("/api/users/forgot-password", { email, captcha });
        setSent(true);
        setCode("");
        setLeft(LIFETIME);
      } catch (e) {
        if (e.response?.status !== 404) throw e;
        toast.error(errorText(e), { position: "top-center", autoClose: 4000 });
      } finally {
        captchaRef.current?.reset();
        setCaptcha("");
      }
    });
  };

  const reset = (event) => {
    event.preventDefault();
    if (password !== confirm) return setError("The new passwords do not match.");
    run(async () => {
      const { data } = await axios.post("/api/users/reset-password", { email, code, password });
      onDone(data.message);
    });
  };

  const captchaBox = (
    <div className="auth-captcha">
      <Suspense fallback={null}>
        <ReCAPTCHA ref={captchaRef} sitekey={siteKey} onChange={(value) => setCaptcha(value || "")} />
      </Suspense>
    </div>
  );
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <>
      <h2>{sent ? "Enter your code" : "Forgot password"}</h2>
      <p className="hint">
        {sent ? `A 6-digit code was emailed to ${email}.` : "We will email you a 6-digit code that works for 5 minutes."}
      </p>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={sent ? reset : sendCode}>
        {!sent && (
          <>
            <label className="form-label" htmlFor="reset-email">Email</label>
            <input id="reset-email" type="email" className="form-control" required maxLength="60" value={email} onChange={(e) => setEmail(e.target.value)} />
            {captchaBox}
          </>
        )}
        {sent && (
          <>
            <p className={`hint ${left ? "" : "text-danger"}`}>{left ? `Code expires in ${time}` : "The code has expired. Ask for a new one."}</p>
            <label className="form-label" htmlFor="code">6-digit code</label>
            <input id="code" className="form-control" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            <label className="form-label" htmlFor="new-password">New password</label>
            <input id="new-password" type="password" className="form-control" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <label className="form-label" htmlFor="repeat-password">Repeat new password</label>
            <input id="repeat-password" type="password" className="form-control" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </>
        )}
        <button type="submit" className="btn btn-primary auth-submit mt-3" disabled={busy || (sent && !left)}>
          {busy ? "Please wait..." : sent ? "Change password" : "Send code"}
        </button>
      </form>
      {sent && (
        <button type="button" className="link-btn" onClick={() => { setSent(false); setError(""); }}>
          Send a new code
        </button>
      )}
      <button type="button" className="link-btn" onClick={onBack}>
        Back to sign in
      </button>
    </>
  );
};

export default ForgotPassword;

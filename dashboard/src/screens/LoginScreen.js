import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import Toast from "../components/LoadingError/Toast";
import { login } from "../Redux/Actions/userActions";
import Message from "./../components/LoadingError/Error";

// Google's script is heavy: show the form first, then load it.
const ReCAPTCHA = lazy(() => import("react-google-recaptcha"));
const ForgotPassword = lazy(() => import("../components/auth/ForgotPassword"));
// filled in for visitors; the server picks the demo user for the chosen role
const DEMO = { email: "demo@hr360.demo", password: "Demo@12345" };
const SITE_KEY = "6LfOvOonAAAAAIWNgMT_xvjEG4MHIBhGcaZ8Bo0q";

const Login = ({ history }) => {
  const [role, setRole] = useState("");
  const [email, setEmail] = useState(DEMO.email);
  const [password, setPassword] = useState(DEMO.password);
  const [captcha, setCaptcha] = useState("");
  const [error, setError] = useState("");
  const [loginPressed, setLoginPressed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [notice, setNotice] = useState("");

  const dispatch = useDispatch();
  const captchaRef = useRef(null);

  const userLogin = useSelector((state) => state.userLogin);
  const { loading, userInfo } = userLogin;

  useEffect(() => {
    if (role === "Admin" && loginPressed === true &&  userInfo ) {
      history.push("/");
    } else if (role === "Employee" && loginPressed === true &&  userInfo) {
      history.push("/emp");
    } else if (role === "Client" && loginPressed === true &&  userInfo) {
      history.push("/client");
    } 
  }, [role, loginPressed, userInfo, history]);

  // Wake the sleeping server while the user is typing.
  useEffect(() => {
    axios.get("/api/health").catch(() => {});
  }, []);

  // fetch the chosen dashboard in the background, so it opens at once after Login
  useEffect(() => {
    if (role === "Admin") import("./HomeScreen");
    if (role === "Employee") import("./EmpHomeScreen");
    if (role === "Client") import("./ClientHomeScreen");
  }, [role]);

  const handleCaptchaChange = (response) => {
    setCaptcha(response || ""); // null when it expires
    if (response) setError("");
  };

  const submitHandler = (e) => {
    e.preventDefault();

    // Password regex pattern with your requirements
    const passwordPattern =
      /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{6,20}$/;

    if (!captcha) {
      setError("Please tick the reCAPTCHA box first.");
    } else if (!password.match(passwordPattern)) {
      setError(
        "Password must be between 6 and 20 characters and contain at least one special character and one number."
      );
    } else {
      setError("");
      setLoginPressed(true);
      dispatch(login(role, email, password, captcha));
      // each tick can be used once
      captchaRef.current.reset();
      setCaptcha("");
    }
  };

  return (
    <div className="auth">
      <Toast />
      <aside className="auth-brand">
        <h1>Manage people, work and pay in one place.</h1>
        <ul>
          <li><i className="fas fa-clipboard-check"></i> Daily attendance and monthly payroll</li>
          <li><i className="fas fa-tasks"></i> Task boards for teams and client requests</li>
          <li><i className="fas fa-comment"></i> Private one-to-one chat</li>
          <li><i className="fas fa-shield-alt"></i> Role-based access for HR, employees and clients</li>
        </ul>
        <small>HR 360° — your one-stop HR solution</small>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <img src="/images/logo.png" className="auth-logo" alt="HR 360" width="220" height="99" />
          {forgot ? (
            <Suspense fallback={null}>
              <ForgotPassword
                siteKey={SITE_KEY}
                startEmail={email}
                onBack={() => setForgot(false)}
                onDone={(message) => {
                  setNotice(message);
                  setPassword("");
                  setError("");
                  setForgot(false);
                }}
              />
            </Suspense>
          ) : (
          <>
          <h2>Welcome back</h2>
          {notice && <div className="alert alert-success">{notice}</div>}
          <p className="hint">Sign in to continue to your workspace.</p>
          <p className="demo-note">Testing account is filled in. Just choose a role.</p>
          {error && <Message variant="alert-danger">{error}</Message>}
          <form onSubmit={submitHandler}>
            <label className="form-label" htmlFor="Role">Sign in as</label>
            <select id="Role" className="form-control" required value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="">Select role</option>
              <option value="Admin">Admin / HR</option>
              <option value="Employee">Employee</option>
              <option value="Client">Client</option>
            </select>
            <label className="form-label" htmlFor="email">Email</label>
            <input id="email" type="email" className="form-control" required autoComplete="username" placeholder="you@company.com" maxLength="60" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className="form-label" htmlFor="password">Password</label>
            <div className="password-box">
              <input id="password" type={showPassword ? "text" : "password"} className="form-control" required autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
              </button>
            </div>
            <button type="button" className="link-btn forgot" onClick={() => { setForgot(true); setNotice(""); setCaptcha(""); }}>
              Forgot password?
            </button>
            <div className="auth-captcha">
              <Suspense fallback={null}>
                <ReCAPTCHA ref={captchaRef} sitekey={SITE_KEY} onChange={handleCaptchaChange} />
              </Suspense>
            </div>
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
          </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Login;

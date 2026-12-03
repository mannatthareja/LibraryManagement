import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { dashboardPaths, useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";
import Loading from "../components/Loading";

export default function LoginPage() {
  const { user, initializing, sessionError, login } = useAuth();
  const navigate = useNavigate();
  const [institutionalId, setInstitutionalId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [assistance, setAssistance] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const loginInFlight = useRef(false);

  if (initializing) return <Loading />;
  if (user) return <Navigate to={dashboardPaths[user.role]} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (loginInFlight.current) return;
    setSubmitted(true);
    setRequestError("");
    const fieldErrors = {};
    if (!institutionalId.trim()) fieldErrors.id = "Please enter your institutional ID.";
    if (!password) fieldErrors.password = "Please enter your password.";
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    loginInFlight.current = true;
    setSubmitting(true);
    try {
      const account = await login(institutionalId.trim(), password);
      navigate(dashboardPaths[account.role], { replace: true });
    } catch (error) {
      setRequestError(error.message);
    } finally {
      loginInFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page min-h-screen">
      <main className="login-main px-4 sm:px-8">
        <div className="login-container w-full">
          <Link to="/" className="login-brand no-underline">
            <img src="/assets/images/logo.png" alt="" />
            <h1>LibBrigade</h1>
          </Link>
          <section className="login-card">
            <div className="login-heading">
              <h2>Login to Your Account</h2>
              <p>Use your institutional ID and password</p>
            </div>
            <ErrorMessage message={requestError || (!submitted && sessionError)} />
            <form className="login-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
              <div className="form-group">
                <label htmlFor="institutionalId">Institutional ID</label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">✉</span>
                  <input id="institutionalId" name="institutionalId" className="has-icon"
                    placeholder="Enter your institutional ID" autoComplete="username"
                    value={institutionalId} onChange={(event) => setInstitutionalId(event.target.value)}
                    aria-invalid={Boolean(errors.id)} aria-describedby={errors.id ? "id-error" : undefined} required />
                </div>
                {errors.id && <p id="id-error" className="form-error show" role="alert">{errors.id}</p>}
              </div>
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">🔒</span>
                  <input id="password" name="password" className="has-icon pr-28!"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password" autoComplete="current-password"
                    value={password} onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} required />
                  <button className="password-toggle text-sm" type="button"
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? "Hide" : "Show"} password
                  </button>
                </div>
                {errors.password && <p id="password-error" className="form-error show" role="alert">{errors.password}</p>}
              </div>
              <div className="form-options">
                <button className="forgot-password border-0 bg-transparent" type="button"
                  onClick={() => setAssistance(!assistance)} aria-expanded={assistance}>
                  Forgot Password?
                </button>
              </div>
              {assistance && <p role="status" className="text-sm text-slate-600">
                For password assistance, please contact the university library administrator.
              </p>}
              <button type="submit" className="login-button" disabled={submitting}>
                {submitting ? "Signing in…" : "Login"}
              </button>
            </form>
            <div className="access-divider"><span>Official Access Only</span></div>
            <div className="access-notice">
              <div className="notice-icon" aria-hidden="true">ⓘ</div>
              <div>
                <h3>Official Access Only</h3>
                <p>Use your institutional ID to log in. Unauthorized access is strictly prohibited.</p>
              </div>
            </div>
          </section>
        </div>
      </main>
      <footer className="login-footer ml-0!">© 2026 LibBrigade. All rights reserved.</footer>
    </div>
  );
}

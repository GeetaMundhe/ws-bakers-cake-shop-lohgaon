import { useState } from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import { Cake, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../AuthContext";

export default function Login() {
  const { admin, login } = useAuth();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (admin) return <Navigate to={loc.state?.from || "/admin/dashboard"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email.trim(), password);   // success -> redirect happens above
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="adm adm-login">
      <form className="adm-login-card" onSubmit={submit}>
        <div className="adm-login-logo"><Cake size={30} /></div>
        <h2>WS Bakers Admin</h2>
        <p className="adm-muted">Sign in to manage your shop</p>

        {error && <div className="adm-error">{error}</div>}

        <div className="adm-field">
          <label htmlFor="email">Email</label>
          <div className="adm-input-wrap">
            <Mail size={18} />
            <input id="email" type="email" autoComplete="username" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="adm-field">
          <label htmlFor="password">Password</label>
          <div className="adm-input-wrap">
            <Lock size={18} />
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password"
              placeholder="Your password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="adm-eye" onClick={() => setShow(!show)} aria-label="Show password">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button className="adm-btn" disabled={busy}>{busy ? "Signing in..." : "Sign In"}</button>
        <Link to="/" className="adm-back">← Back to website</Link>
      </form>
    </div>
  );
}
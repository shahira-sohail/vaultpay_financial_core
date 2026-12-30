import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Wallet } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import "./Login.css";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const authenticatedUser = await login(email, password);

      navigate(
        authenticatedUser.role === "ADMIN"
          ? "/admin"
          : "/dashboard",
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to sign in. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-logo"><Wallet size={25} /></div>
        <span className="brand-name">VaultPay</span>
        <div className="brand-message">
          <span className="eyebrow">NEXUS CORPORATE SERVICES</span>
          <h1>Financial operations, built on trust.</h1>
          <p>
            A secure workspace for corporate invoices,
            payments and financial records.
          </p>
          <div className="brand-security">
            <ShieldCheck size={18} />
            Protected by role-based access control
          </div>
        </div>
        <span className="brand-footer">VAULTPAY FINANCIAL CORE · 2026</span>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <span className="eyebrow">SECURE ACCESS</span>
          <h2>Welcome back</h2>
          <p className="login-subtitle">
            Sign in to access your financial workspace.
          </p>

          <label htmlFor="email">Business email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <div className="form-error">{error}</div>}

          <button type="submit" disabled={submitting}>
            {submitting ? "Authenticating..." : "Sign in securely"}
            {!submitting && <ArrowRight size={18} />}
          </button>

          <p className="login-note">
            Access is restricted to authorised corporate accounts.
          </p>
        </form>
      </section>
    </main>
  );
}
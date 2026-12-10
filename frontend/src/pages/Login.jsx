import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";
import { useAuth } from "../context/AuthContext";
import { BrandLogo, IconEye, IconShield, IconUser, IconUsers } from "../components/Icons";

const Login = () => {
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { usernameOrEmail, password });
      login(res.data);
      if (res.data.role === "Admin") {
        navigate("/admin/add-employee");
      } else {
        navigate("/employee/home");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid credentials. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  const fillAdminDemo = () => {
    setUsernameOrEmail("admin");
    setPassword("admin124");
    setError("");
  };

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="auth-hero-brand">
          <BrandLogo />
          <span>EMS Workspace</span>
        </div>

        <div className="auth-hero-copy">
          <span className="hero-badge">Role-Based Workforce Platform</span>
          <h1>Manage your team with clarity and speed.</h1>
          <p>
            One unified portal for HR administrators to onboard employees and for team members to
            access their digital workplace identity.
          </p>

          <div className="hero-features">
            <div className="hero-feature-item">
              <div className="hero-feature-icon">
                <IconUsers />
              </div>
              <div>
                <strong>Live Employee Directory</strong>
                <span>Onboard talent with photo IDs and search your workforce instantly.</span>
              </div>
            </div>
            <div className="hero-feature-item">
              <div className="hero-feature-icon">
                <IconShield />
              </div>
              <div>
                <strong>JWT Secured Access</strong>
                <span>Dedicated Admin Console and Employee Portal with strict role guards.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-hero-footer">
          ASP.NET Core 8 Web API &bull; React SPA &bull; MSSQL Server
        </div>
      </section>

      <section className="auth-panel">
        <form className="auth-form-card" onSubmit={handleSubmit}>
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in with your admin username or work email.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="field-group">
            <label className="field-label" htmlFor="login-username">
              Username or Work Email
            </label>
            <div className="input-wrap">
              <span className="input-icon">
                <IconUser />
              </span>
              <input
                id="login-username"
                className="input-control with-icon"
                type="text"
                placeholder="admin or name@company.com"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">
              Password
            </label>
            <div className="input-wrap">
              <input
                id="login-password"
                className="input-control with-toggle"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="toggle-pass-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <IconEye open={showPassword} />
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Signing in..." : "Sign in to Workspace"}
          </button>

          <div className="demo-hint">
            <span>
              Admin: <code>admin</code> / <code>admin124</code>
            </span>
            <button type="button" className="demo-fill-btn" onClick={fillAdminDemo}>
              Auto-fill
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default Login;

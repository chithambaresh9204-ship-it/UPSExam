import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BrandLogo, IconHome, IconLogout, IconUser, IconUserPlus, getInitials } from "./Icons";

const Navbar = () => {
  const { token, role, fullName, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!token || (role !== "Employee" && role !== "Admin")) return null;

  const isActive = (path) => location.pathname === path;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <Link
            to={role === "Admin" ? "/admin/add-employee" : "/employee/home"}
            className="brand-link"
          >
            <BrandLogo />
            <div className="brand-text">
              <span className="brand-name">WorkNest Employee WorkSpace</span>
              <span className="brand-tag">
                {role === "Admin" ? "Admin Console" : "Employee Portal"}
              </span>
            </div>
          </Link>

          <nav className="nav-pills" aria-label="Primary Navigation">
            {role === "Admin" && (
              <Link
                to="/admin/add-employee"
                className={`nav-pill ${isActive("/admin/add-employee") ? "active" : ""}`}
              >
                <IconUserPlus />
                <span>People &amp; Onboarding</span>
              </Link>
            )}

            {role === "Employee" && (
              <>
                <Link
                  to="/employee/home"
                  className={`nav-pill ${isActive("/employee/home") ? "active" : ""}`}
                >
                  <IconHome />
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/employee/profile"
                  className={`nav-pill ${isActive("/employee/profile") ? "active" : ""}`}
                >
                  <IconUser />
                  <span>My Profile</span>
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="topbar-right">
          <div className="user-chip">
            <span className="user-avatar-mini">{getInitials(fullName)}</span>
            <div className="user-chip-meta">
              <span className="user-chip-name">{fullName}</span>
              <span className={`role-dot ${role === "Admin" ? "admin" : "employee"}`}>
                {role}
              </span>
            </div>
          </div>

          <button type="button" className="btn-logout" onClick={handleLogout}>
            <IconLogout />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

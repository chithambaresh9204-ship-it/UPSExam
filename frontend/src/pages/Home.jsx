import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getFallbackAvatar, getProfileImageUrl } from "../api/axiosConfig";
import {
  IconBriefcase,
  IconCalendar,
  IconMail,
  IconPhone,
  IconShield,
  IconUser,
} from "../components/Icons";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const formatDate = (iso) => {
  if (!iso) return "Active Member";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const Home = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/employee/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load your workspace information."));
  }, []);

  if (error) {
    return (
      <main className="workspace-page">
        <div className="alert alert-error">{error}</div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="workspace-page">
        <div className="loading-card">Loading your employee workspace...</div>
      </main>
    );
  }

  const empCode = `EMP-${String(profile.id).padStart(4, "0")}`;
  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <main className="workspace-page">
      <section className="hero-banner">
        <div className="hero-profile-group">
          <div className="avatar-ring-wrap">
            <img
              src={getProfileImageUrl(profile.profilePicUrl, profile.fullName)}
              alt={profile.fullName}
              className="avatar-hero"
              onError={(e) => {
                e.currentTarget.src = getFallbackAvatar(profile.fullName);
              }}
            />
            <span className="online-indicator" title="Active" />
          </div>

          <div>
            <div className="hero-eyebrow">{getGreeting()}</div>
            <h1>Welcome, {profile.fullName}!</h1>
            <div className="hero-meta-row">
              <span className="hero-chip">
                <IconBriefcase />
                <span>{profile.designation || "Team Member"}</span>
              </span>
              <span className="hero-chip">{empCode}</span>
              <span className="hero-chip">
                <IconCalendar />
                <span>{todayFormatted}</span>
              </span>
            </div>
          </div>
        </div>

        <Link to="/employee/profile" className="btn-secondary">
          <IconUser />
          <span>View Digital ID</span>
        </Link>
      </section>

      <div className="dashboard-grid">
        <section className="panel-card">
          <div className="panel-title-row">
            <div>
              <h2>Workforce Snapshot</h2>
              <div className="panel-subtitle">Your verified account details on file</div>
            </div>
            <span className="badge-pill success">Active</span>
          </div>

          <div className="info-rows">
            <div className="info-row">
              <span className="info-row-left">
                <IconMail />
                <span>Work Email</span>
              </span>
              <span className="info-row-value">{profile.email}</span>
            </div>

            <div className="info-row">
              <span className="info-row-left">
                <IconPhone />
                <span>Mobile Number</span>
              </span>
              <span className="info-row-value">{profile.mobileNumber}</span>
            </div>

            <div className="info-row">
              <span className="info-row-left">
                <IconBriefcase />
                <span>Designation</span>
              </span>
              <span className="info-row-value">{profile.designation}</span>
            </div>

            <div className="info-row">
              <span className="info-row-left">
                <IconCalendar />
                <span>Onboarded On</span>
              </span>
              <span className="info-row-value">{formatDate(profile.createdAt)}</span>
            </div>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-title-row">
            <div>
              <h2>Portal Readiness</h2>
              <div className="panel-subtitle">Everything configured for your account</div>
            </div>
            <span className="badge-pill">
              <IconShield />
            </span>
          </div>

          <div className="checklist-list">
            <div className="checklist-item">
              <span className="check-dot">&#10003;</span>
              <div>
                <strong>Profile &amp; Portrait Verified</strong>
                <span>Your photo ID is synced across your workspace and profile card.</span>
              </div>
            </div>

            <div className="checklist-item">
              <span className="check-dot">&#10003;</span>
              <div>
                <strong>JWT Session Active</strong>
                <span>Protected access enabled for your Employee Portal routes.</span>
              </div>
            </div>

            <div className="checklist-item">
              <span className="check-dot">&#10003;</span>
              <div>
                <strong>Digital ID Card Issued</strong>
                <span>Visit My Profile anytime to inspect or copy your contact records.</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Home;

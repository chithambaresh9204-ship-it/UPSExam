import React, { useEffect, useState } from "react";
import api, { getFallbackAvatar, getProfileImageUrl } from "../api/axiosConfig";
import {
  IconBriefcase,
  IconCalendar,
  IconCopy,
  IconMail,
  IconPhone,
  IconShield,
} from "../components/Icons";

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    api
      .get("/employee/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load profile."));
  }, []);

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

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
        <div className="loading-card">Loading employee profile...</div>
      </main>
    );
  }

  const empCode = `EMP-${String(profile.id).padStart(4, "0")}`;
  const joinedDate = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Active";

  return (
    <main className="workspace-page">
      <div className="page-header">
        <div>
          <h1>My Profile &amp; Digital ID</h1>
          <p>Official employee record synced with EMS Workspace.</p>
        </div>
      </div>

      <div className="profile-layout">
        <aside className="id-card" aria-label="Digital Employee ID Card">
          <div className="id-card-banner">
            <span>EMS Workspace</span>
            <span>Official ID</span>
          </div>

          <div className="id-card-body">
            <div className="id-avatar-wrap">
              <img
                src={getProfileImageUrl(profile.profilePicUrl, profile.fullName)}
                alt={profile.fullName}
                className="id-avatar"
                onError={(e) => {
                  e.currentTarget.src = getFallbackAvatar(profile.fullName);
                }}
              />
            </div>

            <h2>{profile.fullName}</h2>
            <p className="id-designation">{profile.designation}</p>

            <div className="id-code-box">
              <IconShield />
              <span>{empCode}</span>
              <span>&bull;</span>
              <span style={{ color: "#059669" }}>Verified</span>
            </div>
          </div>
        </aside>

        <section className="panel-card">
          <div className="panel-title-row">
            <div>
              <h2>Employment &amp; Contact Information</h2>
              <div className="panel-subtitle">Click Copy to save details to your clipboard</div>
            </div>
            <span className="badge-pill success">Active Employee</span>
          </div>

          <div className="info-rows">
            <div className="info-row">
              <span className="info-row-left">
                <IconMail />
                <span>Email Address</span>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <span className="info-row-value">{profile.email}</span>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => handleCopy("email", profile.email)}
                >
                  <IconCopy />
                  <span>{copiedField === "email" ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="info-row">
              <span className="info-row-left">
                <IconPhone />
                <span>Mobile Number</span>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <span className="info-row-value">{profile.mobileNumber}</span>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => handleCopy("mobile", profile.mobileNumber)}
                >
                  <IconCopy />
                  <span>{copiedField === "mobile" ? "Copied" : "Copy"}</span>
                </button>
              </div>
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
                <span>Member Since</span>
              </span>
              <span className="info-row-value">{joinedDate}</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Profile;

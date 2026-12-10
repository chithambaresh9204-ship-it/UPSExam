import React, { useCallback, useEffect, useMemo, useState } from "react";
import api, { getFallbackAvatar, getProfileImageUrl } from "../api/axiosConfig";
import {
  IconBriefcase,
  IconEye,
  IconSearch,
  IconShield,
  IconTrash,
  IconUpload,
  IconUserPlus,
  IconUsers,
} from "../components/Icons";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  password: "",
  mobileNumber: "",
  designation: "",
};

const AddEmployee = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [dirLoading, setDirLoading] = useState(true);
  const [dirError, setDirError] = useState(null);
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchEmployees = useCallback(async () => {
    setDirError(null);
    try {
      const res = await api.get("/employee");
      setEmployees(res.data || []);
    } catch (err) {
      setDirError(
        err.response?.status === 404
          ? "Directory endpoint not found — please restart the backend API."
          : "Could not load employee directory."
      );
    } finally {
      setDirLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setFile(selected || null);
    if (selected) {
      setPreview(URL.createObjectURL(selected));
    } else {
      setPreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!file) {
      setError("Please select a profile picture (.jpg, .jpeg, or .png).");
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      const pascalKey = key.charAt(0).toUpperCase() + key.slice(1);
      formData.append(pascalKey, value);
    });
    formData.append("ProfilePicture", file);

    setLoading(true);
    try {
      await api.post("/employee/register", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage(`${form.fullName} has been onboarded and can now sign in.`);
      setForm(INITIAL_FORM);
      setFile(null);
      setPreview(null);
      e.target.reset();
      fetchEmployees();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to register employee.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/employee/${id}`);
      setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove employee.");
    }
  };

  const uniqueDesignations = useMemo(
    () => new Set(employees.map((e) => e.designation?.trim().toLowerCase()).filter(Boolean)).size,
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q)
    );
  }, [employees, search]);

  return (
    <main className="workspace-page">
      <div className="page-header">
        <div>
          <h1>People &amp; Onboarding</h1>
          <p>Register new employees, issue login credentials, and manage your active directory.</p>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Organization Metrics">
        <div className="kpi-card">
          <div className="kpi-icon indigo">
            <IconUsers />
          </div>
          <div>
            <div className="kpi-label">Total Employees</div>
            <div className="kpi-value">{employees.length}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon violet">
            <IconBriefcase />
          </div>
          <div>
            <div className="kpi-label">Active Roles</div>
            <div className="kpi-value">{uniqueDesignations}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon emerald">
            <IconShield />
          </div>
          <div>
            <div className="kpi-label">Database Status</div>
            <div className="kpi-value" style={{ fontSize: "1.1rem" }}>
              EMSDb Online
            </div>
          </div>
        </div>
      </section>

      <div className="admin-grid">
        <section className="panel-card">
          <div className="panel-title-row">
            <div>
              <h2>Onboard New Employee</h2>
              <div className="panel-subtitle">Creates an active account with role &ldquo;Employee&rdquo;</div>
            </div>
            <span className="badge-pill">
              <IconUserPlus />
            </span>
          </div>

          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} encType="multipart/form-data">
            <div className="field-group">
              <label className="field-label" htmlFor="emp-fullname">
                Full Name
              </label>
              <input
                id="emp-fullname"
                className="input-control"
                name="fullName"
                placeholder="e.g. Aarav Nair"
                value={form.fullName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="emp-email">
                Work Email (Login ID)
              </label>
              <input
                id="emp-email"
                className="input-control"
                type="email"
                name="email"
                placeholder="aarav.nair@company.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-two-col">
              <div className="field-group">
                <label className="field-label" htmlFor="emp-password">
                  Temporary Password
                </label>
                <div className="input-wrap">
                  <input
                    id="emp-password"
                    className="input-control with-toggle"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Min 6 chars"
                    value={form.password}
                    onChange={handleChange}
                    required
                    minLength={6}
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

              <div className="field-group">
                <label className="field-label" htmlFor="emp-mobile">
                  Mobile Number
                </label>
                <input
                  id="emp-mobile"
                  className="input-control"
                  name="mobileNumber"
                  placeholder="+91 98765 43210"
                  value={form.mobileNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="emp-designation">
                Designation
              </label>
              <input
                id="emp-designation"
                className="input-control"
                name="designation"
                placeholder="e.g. Senior Software Engineer"
                value={form.designation}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label">Profile Portrait (.jpg, .jpeg, .png)</label>
              <div className="upload-zone">
                <input type="file" accept=".jpg,.jpeg,.png" onChange={handleFileChange} required />
                {preview ? (
                  <img src={preview} alt="Selected portrait preview" className="upload-thumb" />
                ) : (
                  <div className="upload-placeholder-icon">
                    <IconUpload />
                  </div>
                )}
                <div className="upload-meta">
                  <strong>{file ? file.name : "Click or drop a photo to upload"}</strong>
                  <span>
                    {file
                      ? `${Math.max(1, Math.round(file.size / 1024))} KB • Ready`
                      : "Square portrait recommended for employee ID card"}
                  </span>
                </div>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              <IconUserPlus />
              <span>{loading ? "Registering Employee..." : "Register Employee"}</span>
            </button>
          </form>
        </section>

        <section className="panel-card">
          <div className="panel-title-row" style={{ flexWrap: "wrap" }}>
            <div>
              <h2>Employee Directory</h2>
              <div className="panel-subtitle">
                {filteredEmployees.length} of {employees.length} team members shown
              </div>
            </div>

            <div className="search-bar input-wrap">
              <span className="input-icon">
                <IconSearch />
              </span>
              <input
                className="input-control with-icon"
                type="search"
                placeholder="Search name, email, role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {dirError && <div className="alert alert-error">{dirError}</div>}

          {dirLoading ? (
            <div className="empty-state">Loading employee directory...</div>
          ) : filteredEmployees.length === 0 ? (
            <div className="empty-state">
              {employees.length === 0
                ? "No employees registered yet. Use the form on the left to onboard your first team member."
                : "No employees match your search query."}
            </div>
          ) : (
            <div className="directory-list">
              {filteredEmployees.map((emp) => (
                <div key={emp.id} className="directory-item">
                  <div className="directory-person">
                    <img
                      src={getProfileImageUrl(emp.profilePicUrl, emp.fullName)}
                      alt={emp.fullName}
                      className="directory-avatar"
                      onError={(e) => {
                        e.currentTarget.src = getFallbackAvatar(emp.fullName);
                      }}
                    />
                    <div className="directory-info">
                      <div className="directory-name-row">
                        <span className="directory-name">{emp.fullName}</span>
                        <span className="badge-pill">{emp.designation}</span>
                        <span className="badge-pill success">
                          EMP-{String(emp.id).padStart(4, "0")}
                        </span>
                      </div>
                      <div className="directory-sub">
                        {emp.email} &bull; {emp.mobileNumber}
                      </div>
                    </div>
                  </div>

                  <div className="directory-actions">
                    {confirmDeleteId === emp.id ? (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem", color: "#e11d48", borderColor: "#fecdd3" }}
                          onClick={() => handleDelete(emp.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-icon-danger"
                        title={`Remove ${emp.fullName}`}
                        onClick={() => setConfirmDeleteId(emp.id)}
                      >
                        <IconTrash />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default AddEmployee;

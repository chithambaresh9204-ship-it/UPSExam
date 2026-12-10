# Employee Management System (EMS) — Full Stack Implementation Guide

**Stack:** ASP.NET Core Web API (.NET 8) + React.js (v18+) + MSSQL + JWT Auth

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Part 1: Backend (ASP.NET Core Web API)](#part-1-backend)
   - Project Setup & NuGet Packages
   - appsettings.json
   - Models & DTOs
   - AppDbContext
   - AuthController
   - EmployeeController
   - Program.cs
3. [Part 2: Frontend (React.js)](#part-2-frontend)
   - Folder Structure
   - Axios Config
   - Auth Context
   - Protected Route & Routing
   - Pages & Components
   - Styling
4. [Database Schema](#database-schema)
5. [Running the Project (Migrations & Startup)](#running-the-project)

---

## Architecture Overview

```
┌─────────────┐      JWT Bearer       ┌──────────────────┐      EF Core      ┌─────────────┐
│   React SPA │ ───────────────────▶  │ ASP.NET Core API │ ─────────────────▶│  MSSQL DB   │
│ (port 3000) │ ◀───────────────────  │   (port 7001)     │ ◀─────────────────│  (Users)    │
└─────────────┘     JSON + Files      └──────────────────┘                   └─────────────┘
```

- **Admin** → `admin / admin124` (seeded) → `/admin/add-employee`
- **Employee** → registered by Admin → logs in with Email/Password → `/employee/home`

---

## Part 1: Backend

### 1.1 Project Setup

```bash
dotnet new webapi -n EMS.API
cd EMS.API

dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Tools
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package BCrypt.Net-Next
dotnet add package Swashbuckle.AspNetCore
```

### 1.2 `appsettings.json`

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=EMSDb;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "JwtSettings": {
    "Key": "THIS_IS_A_SUPER_SECRET_KEY_CHANGE_ME_IN_PRODUCTION_32CHARS+",
    "Issuer": "EMS.API",
    "Audience": "EMS.Client",
    "DurationInMinutes": 120
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
```

### 1.3 Models & DTOs

**`Models/User.cs`**

```csharp
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EMS.API.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string UsernameOrEmail { get; set; } = string.Empty; // "admin" or Employee Email

        [Required]
        public string PasswordHash { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? MobileNumber { get; set; }

        [MaxLength(100)]
        public string? Designation { get; set; }

        [MaxLength(500)]
        public string? ProfilePicUrl { get; set; }

        [Required, MaxLength(20)]
        public string Role { get; set; } = "Employee"; // "Admin" or "Employee"

        [Column(TypeName = "datetime2")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
```

**`DTOs/LoginDto.cs`**

```csharp
namespace EMS.API.DTOs
{
    public class LoginDto
    {
        public string UsernameOrEmail { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}
```

**`DTOs/RegisterEmployeeDto.cs`**

```csharp
using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace EMS.API.DTOs
{
    public class RegisterEmployeeDto
    {
        [Required]
        public string FullName { get; set; } = string.Empty;

        [Required, EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required, MinLength(6)]
        public string Password { get; set; } = string.Empty;

        [Required]
        public string MobileNumber { get; set; } = string.Empty;

        [Required]
        public string Designation { get; set; } = string.Empty;

        [Required]
        public IFormFile ProfilePicture { get; set; } = null!;
    }
}
```

**`DTOs/EmployeeProfileDto.cs`**

```csharp
namespace EMS.API.DTOs
{
    public class EmployeeProfileDto
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string MobileNumber { get; set; } = string.Empty;
        public string Designation { get; set; } = string.Empty;
        public string? ProfilePicUrl { get; set; }
    }
}
```

**`DTOs/AuthResponseDto.cs`**

```csharp
namespace EMS.API.DTOs
{
    public class AuthResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public int? EmployeeId { get; set; }
    }
}
```

### 1.4 Data Context

**`Data/AppDbContext.cs`**

```csharp
using Microsoft.EntityFrameworkCore;
using EMS.API.Models;

namespace EMS.API.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>()
                .HasIndex(u => u.UsernameOrEmail)
                .IsUnique();

            base.OnModelCreating(modelBuilder);
        }
    }
}
```

### 1.5 Controllers

**`Controllers/AuthController.cs`**

```csharp
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using EMS.API.Data;
using EMS.API.DTOs;

namespace EMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _config;

        public AuthController(AppDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UsernameOrEmail == dto.UsernameOrEmail);

            if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                return Unauthorized(new { message = "Invalid credentials" });

            var token = GenerateJwtToken(user);

            return Ok(new AuthResponseDto
            {
                Token = token,
                Role = user.Role,
                FullName = user.FullName,
                EmployeeId = user.Role == "Employee" ? user.Id : null
            });
        }

        private string GenerateJwtToken(Models.User user)
        {
            var jwtSettings = _config.GetSection("JwtSettings");
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(ClaimTypes.Name, user.FullName)
            };

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(double.Parse(jwtSettings["DurationInMinutes"]!)),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
```

**`Controllers/EmployeeController.cs`**

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using EMS.API.Data;
using EMS.API.DTOs;
using EMS.API.Models;

namespace EMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmployeeController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;

        public EmployeeController(AppDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        // POST api/employee/register  (Admin only)
        [HttpPost("register")]
        [Authorize(Roles = "Admin")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> Register([FromForm] RegisterEmployeeDto dto)
        {
            if (await _context.Users.AnyAsync(u => u.UsernameOrEmail == dto.Email))
                return Conflict(new { message = "An employee with this email already exists." });

            var allowedExt = new[] { ".jpg", ".jpeg", ".png" };
            var ext = Path.GetExtension(dto.ProfilePicture.FileName).ToLowerInvariant();
            if (!allowedExt.Contains(ext))
                return BadRequest(new { message = "Only .jpg, .jpeg, .png files are allowed." });

            var uploadsFolder = Path.Combine(_env.WebRootPath ?? "wwwroot", "uploads", "profiles");
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{ext}";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await dto.ProfilePicture.CopyToAsync(stream);
            }

            var user = new User
            {
                FullName = dto.FullName,
                UsernameOrEmail = dto.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                MobileNumber = dto.MobileNumber,
                Designation = dto.Designation,
                ProfilePicUrl = $"/uploads/profiles/{fileName}",
                Role = "Employee",
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return StatusCode(201, new { message = "Employee registered successfully.", employeeId = user.Id });
        }

        // GET api/employee/me  (Employee only)
        [HttpGet("me")]
        [Authorize(Roles = "Employee")]
        public async Task<IActionResult> GetMyProfile()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdClaim == null || !int.TryParse(userIdClaim, out int userId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound();

            var profile = new EmployeeProfileDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.UsernameOrEmail,
                MobileNumber = user.MobileNumber ?? "",
                Designation = user.Designation ?? "",
                ProfilePicUrl = user.ProfilePicUrl
            };

            return Ok(profile);
        }
    }
}
```

### 1.6 `Program.cs`

```csharp
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using EMS.API.Data;
using EMS.API.Models;

var builder = WebApplication.CreateBuilder(args);

// 1. DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// 2. CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactClient", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// 3. JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };
});

builder.Services.AddAuthorization();

// 4. Controllers + Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "EMS API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter: Bearer {your token}"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// 5. Seed default Admin
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();

    if (!db.Users.Any(u => u.Role == "Admin"))
    {
        db.Users.Add(new User
        {
            FullName = "System Admin",
            UsernameOrEmail = "admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin124"),
            Role = "Admin",
            CreatedAt = DateTime.UtcNow
        });
        db.SaveChanges();
    }
}

// 6. Middleware pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseStaticFiles(); // serves wwwroot/uploads/profiles/*
app.UseCors("AllowReactClient");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
```

---

## Part 2: Frontend

### 2.1 Folder Structure

```
src/
├── api/
│   └── axiosConfig.js
├── context/
│   └── AuthContext.jsx
├── components/
│   ├── ProtectedRoute.jsx
│   └── Navbar.jsx
├── pages/
│   ├── Login.jsx
│   ├── AddEmployee.jsx
│   ├── Home.jsx
│   └── Profile.jsx
├── App.js
├── App.css
└── index.js
```

```bash
npx create-react-app ems-client
cd ems-client
npm install axios react-router-dom
```

### 2.2 `src/api/axiosConfig.js`

```javascript
import axios from "axios";

const api = axios.create({
  baseURL: "https://localhost:7001/api",
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Optional: auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 2.3 `src/context/AuthContext.jsx`

```jsx
import React, { createContext, useState, useContext } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [fullName, setFullName] = useState(localStorage.getItem("fullName"));

  const login = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("fullName", data.fullName);
    setToken(data.token);
    setRole(data.role);
    setFullName(data.fullName);
  };

  const logout = () => {
    localStorage.clear();
    setToken(null);
    setRole(null);
    setFullName(null);
  };

  return (
    <AuthContext.Provider value={{ token, role, fullName, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
```

### 2.4 `src/components/ProtectedRoute.jsx`

```jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
```

### 2.5 `src/components/Navbar.jsx`

```jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { role, fullName, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (role !== "Employee") return null;

  return (
    <nav className="navbar">
      <div className="navbar-brand">EMS</div>
      <div className="navbar-links">
        <Link to="/employee/home">Home</Link>
        <Link to="/employee/profile">Profile</Link>
        <span className="navbar-user">Hi, {fullName}</span>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;
```

### 2.6 `src/pages/Login.jsx`

```jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Employee Management System</h2>
        <p className="subtitle">Sign in to continue</p>

        {error && <div className="alert alert-error">{error}</div>}

        <label>Username / Email</label>
        <input
          type="text"
          value={usernameOrEmail}
          onChange={(e) => setUsernameOrEmail(e.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>
    </div>
  );
};

export default Login;
```

### 2.7 `src/pages/AddEmployee.jsx`

```jsx
import React, { useState } from "react";
import api from "../api/axiosConfig";

const AddEmployee = () => {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    mobileNumber: "",
    designation: "",
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setFile(selected);
    if (selected) setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!file) {
      setError("Please select a profile picture.");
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
      setMessage("Employee registered successfully!");
      setForm({ fullName: "", email: "", password: "", mobileNumber: "", designation: "" });
      setFile(null);
      setPreview(null);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to register employee.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="card">
        <h2>Add New Employee</h2>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <label>Full Name</label>
          <input name="fullName" value={form.fullName} onChange={handleChange} required />

          <label>Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required />

          <label>Password</label>
          <input type="password" name="password" value={form.password} onChange={handleChange} required minLength={6} />

          <label>Mobile Number</label>
          <input name="mobileNumber" value={form.mobileNumber} onChange={handleChange} required />

          <label>Designation</label>
          <input name="designation" value={form.designation} onChange={handleChange} required />

          <label>Profile Picture</label>
          <input type="file" accept=".jpg,.jpeg,.png" onChange={handleFileChange} required />

          {preview && (
            <img src={preview} alt="Preview" className="profile-preview" />
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Register Employee"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddEmployee;
```

### 2.8 `src/pages/Home.jsx`

```jsx
import React, { useEffect, useState } from "react";
import api from "../api/axiosConfig";

const BASE_URL = "https://localhost:7001";

const Home = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/employee/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load your information."));
  }, []);

  if (error) return <div className="page-container"><p className="alert alert-error">{error}</p></div>;
  if (!profile) return <div className="page-container"><p>Loading...</p></div>;

  return (
    <div className="page-container">
      <div className="welcome-banner">
        <img
          src={`${BASE_URL}${profile.profilePicUrl}`}
          alt={profile.fullName}
          className="profile-circle"
        />
        <h1>Welcome, {profile.fullName}!</h1>
        <p>{profile.designation}</p>
      </div>
    </div>
  );
};

export default Home;
```

### 2.9 `src/pages/Profile.jsx`

```jsx
import React, { useEffect, useState } from "react";
import api from "../api/axiosConfig";

const BASE_URL = "https://localhost:7001";
const FALLBACK_IMG = "https://via.placeholder.com/150?text=No+Photo";

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/employee/me")
      .then((res) => setProfile(res.data))
      .catch(() => setError("Could not load profile."));
  }, []);

  if (error) return <div className="page-container"><p className="alert alert-error">{error}</p></div>;
  if (!profile) return <div className="page-container"><p>Loading...</p></div>;

  return (
    <div className="page-container">
      <div className="profile-card">
        <img
          src={profile.profilePicUrl ? `${BASE_URL}${profile.profilePicUrl}` : FALLBACK_IMG}
          alt={profile.fullName}
          className="profile-circle"
          onError={(e) => (e.target.src = FALLBACK_IMG)}
        />
        <h2>{profile.fullName}</h2>
        <table className="profile-table">
          <tbody>
            <tr><td>Email</td><td>{profile.email}</td></tr>
            <tr><td>Mobile</td><td>{profile.mobileNumber}</td></tr>
            <tr><td>Designation</td><td>{profile.designation}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Profile;
```

### 2.10 `src/App.js`

```jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import AddEmployee from "./pages/AddEmployee";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import "./App.css";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/admin/add-employee"
            element={
              <ProtectedRoute allowedRoles={["Admin"]}>
                <AddEmployee />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee/home"
            element={
              <ProtectedRoute allowedRoles={["Employee"]}>
                <Home />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee/profile"
            element={
              <ProtectedRoute allowedRoles={["Employee"]}>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
```

### 2.11 `src/App.css`

```css
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
  background: #f4f6f9;
}

.auth-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.auth-card {
  background: #fff;
  padding: 2.5rem;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  width: 100%;
  max-width: 380px;
}

.auth-card h2 { margin-bottom: 0.25rem; color: #2c3e50; }
.subtitle { color: #7f8c8d; margin-bottom: 1.5rem; }

.auth-card label, .card label, .page-container label {
  display: block;
  margin: 0.75rem 0 0.3rem;
  font-weight: 600;
  color: #34495e;
}

.auth-card input, .card input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid #dcdde1;
  border-radius: 8px;
  font-size: 0.95rem;
}

button[type="submit"] {
  width: 100%;
  margin-top: 1.5rem;
  padding: 0.7rem;
  background: #3498db;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}
button[type="submit"]:hover { background: #2980b9; }
button[type="submit"]:disabled { background: #95a5a6; cursor: not-allowed; }

.alert {
  padding: 0.6rem 0.9rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}
.alert-error { background: #fdecea; color: #c0392b; }
.alert-success { background: #eafaf1; color: #27ae60; }

.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #2c3e50;
  padding: 0.8rem 2rem;
  color: #fff;
}
.navbar-brand { font-weight: 700; font-size: 1.2rem; }
.navbar-links { display: flex; align-items: center; gap: 1.2rem; }
.navbar-links a { color: #ecf0f1; text-decoration: none; }
.navbar-links a:hover { color: #3498db; }
.navbar-user { opacity: 0.8; font-size: 0.9rem; }
.logout-btn {
  background: #e74c3c;
  color: #fff;
  border: none;
  padding: 0.4rem 0.9rem;
  border-radius: 6px;
  cursor: pointer;
}
.logout-btn:hover { background: #c0392b; }

.page-container {
  display: flex;
  justify-content: center;
  padding: 3rem 1.5rem;
}

.card, .profile-card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  padding: 2rem;
  width: 100%;
  max-width: 480px;
}

.welcome-banner {
  text-align: center;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  padding: 3rem 2rem;
  width: 100%;
  max-width: 500px;
}

.profile-circle {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid #3498db;
  box-shadow: 0 2px 10px rgba(0,0,0,0.15);
  margin-bottom: 1rem;
}

.profile-preview {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin-top: 0.75rem;
  border: 2px solid #dcdde1;
}

.profile-card { text-align: center; }
.profile-table {
  width: 100%;
  margin-top: 1.5rem;
  border-collapse: collapse;
  text-align: left;
}
.profile-table td {
  padding: 0.6rem 0.4rem;
  border-bottom: 1px solid #ecf0f1;
}
.profile-table td:first-child {
  font-weight: 600;
  color: #7f8c8d;
  width: 40%;
}
```

---

## Database Schema

| Column           | Data Type       | Constraints                | Description                          |
|------------------|-----------------|-----------------------------|---------------------------------------|
| Id               | INT             | PK, IDENTITY(1,1)           | Unique identifier                     |
| FullName         | NVARCHAR(100)   | NOT NULL                    | Employee name or "System Admin"       |
| UsernameOrEmail  | NVARCHAR(150)   | NOT NULL, UNIQUE            | "admin" or Employee Email             |
| PasswordHash     | NVARCHAR(MAX)   | NOT NULL                    | BCrypt hashed password                |
| MobileNumber     | NVARCHAR(20)    | NULLABLE                    | Required for Employees                |
| Designation      | NVARCHAR(100)   | NULLABLE                    | Required for Employees                |
| ProfilePicUrl    | NVARCHAR(500)   | NULLABLE                    | Relative path in wwwroot              |
| Role             | NVARCHAR(20)    | NOT NULL                    | "Admin" or "Employee"                 |
| CreatedAt        | DATETIME2       | DEFAULT GETUTCDATE()        | Record creation timestamp             |

---

## Running the Project

### Backend

```bash
# From EMS.API/ directory
dotnet tool install --global dotnet-ef   # if not already installed

# Create the initial migration
dotnet ef migrations add InitialCreate

# Apply migration to MSSQL (also auto-applied via db.Database.Migrate() in Program.cs)
dotnet ef database update

# Run the API (defaults to https://localhost:7001)
dotnet run
```

On first run, the app auto-seeds:
- **Admin login:** `admin` / `admin124`

### Frontend

```bash
cd ems-client
npm install
npm start   # runs on http://localhost:3000
```

### Verify

1. Open `http://localhost:3000/login`
2. Log in as `admin` / `admin124` → redirected to **Add Employee**
3. Register a new employee with a profile picture
4. Log out, log back in with the employee's email/password → redirected to **Employee Home**
5. Visit **Profile** to see full details

### HTTP Status Codes Used

| Code | Scenario                                   |
|------|---------------------------------------------|
| 200  | Successful login / profile fetch             |
| 201  | Employee successfully registered             |
| 400  | Invalid file type or missing fields           |
| 401  | Invalid credentials / missing or expired JWT  |
| 403  | Role mismatch (e.g., Employee hitting Admin route) |
| 409  | Duplicate email on registration               |

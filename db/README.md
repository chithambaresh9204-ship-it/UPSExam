# EMS Database (`EMSDb`)

- **SQL Server Instance:** `CHITHAMBARESH\SQLEXPRESS`
- **Database Name:** `EMSDb`

## Files

- `schema.sql` — Idempotent SQL Server schema script generated from EF Core migrations (`backend/Migrations`).

## Setup Options

### Option 1: EF Core Migrations (Recommended)
From `backend/`:
```powershell
dotnet ef database update
```
Starting the backend (`dotnet run` in `backend/`) also runs `db.Database.Migrate()` and seeds the default Admin (`admin` / `admin124`) automatically.

### Option 2: Direct SQL Script
Create the database (if not already present) and apply `schema.sql`:
```powershell
sqlcmd -S "CHITHAMBARESH\SQLEXPRESS" -E -Q "IF DB_ID('EMSDb') IS NULL CREATE DATABASE EMSDb;"
sqlcmd -S "CHITHAMBARESH\SQLEXPRESS" -d "EMSDb" -E -i schema.sql
```

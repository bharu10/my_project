# PostgreSQL Setup Guide for Windows

Backend requires PostgreSQL to run auth (signup/login) and data persistence. Choose one option below:

---

## Option 1: PostgreSQL via Windows Subsystem for Linux (WSL) - Recommended

### Benefits
- Native Linux PostgreSQL
- Better performance
- Easy to manage

### Steps

1. **Install WSL (if not already installed)**
   ```powershell
   wsl --install
   ```
   Restart your computer when prompted.

2. **Install PostgreSQL in WSL**
   ```bash
   wsl
   sudo apt-get update
   sudo apt-get install postgresql postgresql-contrib -y
   ```

3. **Start PostgreSQL service**
   ```bash
   sudo service postgresql start
   ```

4. **Create database and user**
   ```bash
   sudo -u postgres psql
   ```
   
   Then in psql:
   ```sql
   CREATE DATABASE testcase_generator;
   CREATE USER postgres WITH PASSWORD 'postgres';
   ALTER ROLE postgres WITH SUPERUSER;
   \q
   ```

5. **Configure for remote connection**
   ```bash
   sudo nano /etc/postgresql/*/main/postgresql.conf
   ```
   
   Find and change:
   ```
   listen_addresses = 'localhost'
   ```
   to:
   ```
   listen_addresses = '0.0.0.0'
   ```
   
   Save and exit (Ctrl+O, Enter, Ctrl+X).

6. **Allow host connections**
   ```bash
   sudo nano /etc/postgresql/*/main/pg_hba.conf
   ```
   
   Add this line at the end:
   ```
   host    all             all             0.0.0.0/0               md5
   ```
   
   Save and exit.

7. **Restart PostgreSQL**
   ```bash
   sudo service postgresql restart
   ```

8. **Find WSL IP address**
   ```bash
   hostname -I
   ```
   Note the IP (e.g., `172.20.0.1`)

9. **Update backend .env**
   ```
   DB_HOST=<wsl-ip>
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_NAME=testcase_generator
   ```

---

## Option 2: Native Windows PostgreSQL

### Download & Install

1. Download from: https://www.postgresql.org/download/windows/
2. Run installer, follow prompts:
   - Keep default port: `5432`
   - Set password: `postgres`
   - Keep username: `postgres`
   - Allow stack builder: **No**

3. After installation, verify:
   ```powershell
   psql -U postgres -h localhost
   ```

4. Create database:
   ```sql
   CREATE DATABASE testcase_generator;
   \q
   ```

5. Backend .env should be:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_NAME=testcase_generator
   ```

---

## Option 3: PostgreSQL via Chocolatey (Windows Package Manager)

1. **Install Chocolatey** (if not installed)
   ```powershell
   Set-ExecutionPolicy Bypass -Scope Process -Force
   iex ((New-Object System.Net.ServicePointManager).SecurityProtocol = 3072; iex(New-Object Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
   ```

2. **Install PostgreSQL**
   ```powershell
   choco install postgresql --params '/Password:postgres'
   ```

3. **Start service**
   ```powershell
   net start postgresql-x64-14
   ```
   (Replace `14` with your installed version)

4. **Create database**
   ```powershell
   psql -U postgres -c "CREATE DATABASE testcase_generator;"
   ```

---

## Verify PostgreSQL is Running

### Test Connection
```powershell
psql -U postgres -h localhost -d testcase_generator
```

Should show:
```
testcase_generator=#
```

Type `\q` to exit.

### Or use backend to test
Start backend - should see:
```
Database initialized successfully
Server running on port 8000
```

---

## Troubleshooting

### "Connection refused on localhost:5432"
- PostgreSQL not running
- Check: `netstat -ano | findstr :5432`
- If empty, start PostgreSQL service

### "Password authentication failed"
- Wrong credentials
- Verify DB_USER and DB_PASSWORD in backend/.env
- Default: postgres / postgres

### WSL Can't Connect from Windows
- Check firewall rules
- Try disabling firewall temporarily for testing
- Ensure IPv4 addressing is correct

### Database Already Exists Error
- Database already created from previous run
- Just continue - backend will use existing DB

---

## Quick Start After Setup

**Terminal 1: Backend**
```powershell
cd backend
npm run dev
```

**Terminal 2: Frontend**
```powershell
cd frontend
npm start
```

**Browser:**
```
http://localhost:3000
```

---

## Details

| Component | Value |
|-----------|-------|
| DB Host | `localhost` or WSL IP |
| DB Port | `5432` |
| DB User | `postgres` |
| DB Password | `postgres` |
| DB Name | `testcase_generator` |
| Backend Port | `8000` |
| Frontend Port | `3000` |

---

That's it! Once PostgreSQL is running and accessible, signup/login will work. 🎉

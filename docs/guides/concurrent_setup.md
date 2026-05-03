# 🎉 Full Stack Running - Test Flow

## ✅ Status
- **Frontend:** Running on http://localhost:3000
- **Backend:** Running on http://localhost:8000 (if PostgreSQL connected)
- **Both:** Running concurrently

---

## 🧪 Test Your Setup

### 1. Open Frontend
```
http://localhost:3000
```

### 2. Test Signup (Create Account)
Click **"Get Started"** → Fill form:
- Email: `test@example.com`
- Password: `TestPass123!`
- Organization: `Test Org` (optional)
- Click **"Sign Up"**

**Expected Result:**
- ✅ Form validates
- ✅ Shows loading spinner
- ✅ Redirects to `/generate` page
- ✅ Navbar shows user email & logout button

### 3. Test Login
If signup worked:
- Click **Logout** (top right)
- Go to `/login`
- Fill credentials and click **Login**
- Should redirect to `/generate`

### 4. Test Generator Page
At `/generate`:
- Fill form:
  - Title: "User login with email"
  - Description: "As a user, I want to login with email and password"
  - Acceptance Criteria: "Should validate email format"
- Click **"Generate Test Cases"**

**Expected Result:**
- Shows loading spinner
- Redirects to `/results/:storyId`
- Displays test case table (if backend DB working)

### 5. Test Export
At `/results`:
- Click **"Export to Excel"** / **JSON** / **CSV**
- Should download file

---

## 🔍 Troubleshooting

### Signup/Login Failed
**Symptoms:** "Error message in red" on form

**Fix:**
1. Check if PostgreSQL is running
2. Check browser DevTools Console (F12) for error details
3. Check backend terminal for error logs
4. Restart backend

### Backend Showing Errors
**Check:**
1. Is PostgreSQL running on localhost:5432?
2. Can you connect? `psql -U postgres -h localhost`
3. Database exists? `\l` in psql (look for `testcase_generator`)

### Frontend Not Loading
**Check:**
1. Is port 3000 in use? `netstat -ano | findstr :3000`
2. Kill process: `taskkill /PID <PID> /F`
3. Restart frontend: `cd frontend && npm start`

---

## 📊 Architecture

```
User Browser (localhost:3000)
    ↓
Frontend React App
    ↓ (API calls to http://localhost:8000)
Backend Express Server (localhost:8000)
    ↓
PostgreSQL Database (localhost:5432)
```

---

## 🚀 Next Steps

1. **Test the full user journey** (signup → generate → export)
2. **Configure LLM API** (OpenAI or Azure)
   - Set in `backend/.env`:
     ```
     OPENAI_API_KEY=sk-your-key
     LLM_PROVIDER=openai
     ```
3. **Deploy when ready** (build frontend, containerize backend)

---

## 💡 Useful Commands

```powershell
# Kill frontend
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Kill backend
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Check PostgreSQL
psql -U postgres -h localhost -d testcase_generator

# View backend logs
cd backend && npm run dev

# View frontend logs
cd frontend && npm start
```

---

## ✨ You're All Set!

Both systems are running. Test the signup/login flow to confirm everything works end-to-end! 🎯

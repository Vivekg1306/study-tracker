# ⚡ QUICK START COMMANDS

## 🔥 **Port Issues - AUTOMATICALLY FIXED!**

### **✅ NEW: Automatic Port Clearing (Recommended)**
The `pnpm dev` command now **automatically clears ports** before starting! No manual steps needed:

```powershell
# Just run this - ports are cleared automatically:
pnpm dev
```

### **Manual Port Clearing (If Needed):**
If you still get port errors, you can manually clear ports:

**Option 1: Node.js Script (Cross-platform)**
```powershell
pnpm run clear-ports
pnpm dev
```

**Option 2: Manual Method**
```powershell
# Find and kill port 3001:
netstat -ano | findstr :3001
taskkill /PID <PID_NUMBER> /F

# Find and kill port 3000:
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F

# Start servers:
pnpm dev
```

---

## 🎯 **Complete Setup (First Time)**

### **1. Database Setup** (Most Important!)
```sql
-- In Supabase SQL Editor:
-- Copy contents of FINAL_FIX_STAGE4.sql and run it
```

### **2. Environment Variables**
```bash
# In apps/api/.env:
GEMINI_API_KEY=your_key_from_makersuite.google.com
AI_PROVIDER=gemini
SUPABASE_URL=your_url
SUPABASE_ANON_KEY=your_key
SUPABASE_SERVICE_KEY=your_key
PORT=3001
```

### **3. Start Servers**
```powershell
pnpm dev  # Automatically clears ports and starts both API and web
```

**Note:** Ports are automatically cleared before starting. If you still get port errors, run `pnpm run clear-ports` first.

---

## 🧪 **Test Everything Works**

### **Quick API Test:**
```bash
node test-endpoints.js
```

### **Browser Tests:**
- http://localhost:3000/portfolio (should show data, not "Unauthorized")
- http://localhost:3000/profile (should let you update info)
- http://localhost:3000/journal (should save entries)
- Any skill → "Generate Quiz" (should show AI questions)

---

## 🐛 **Common Issues & Quick Fixes**

| Problem | Quick Fix |
|---------|-----------|
| **Port already in use** | `pnpm dev` (auto-clears ports) OR `pnpm run clear-ports` then `pnpm dev` |
| **"Unauthorized" on Portfolio** | Run `FINAL_FIX_STAGE4.sql` in Supabase |
| **Quiz shows sample questions** | Add `GEMINI_API_KEY` to `apps/api/.env` |
| **API not responding** | Check `http://localhost:3001/api/health` |
| **Web not loading** | Check `http://localhost:3000` |

---

## ✅ **Daily Workflow**

```powershell
# Every time you start working:
cd D:\study-tracker
pnpm dev

# That's it! Ports are automatically cleared! 🚀
```

**What happens automatically:**
1. Ports 3000 and 3001 are cleared before starting
2. API server starts on port 3001
3. Web server starts on port 3000
4. If port conflicts occur, you'll see helpful error messages with solutions

---

## 📚 **Full Documentation**

- **MASTER_SETUP_GUIDE.md** - Complete setup instructions
- **DEPLOYMENT.md** - Deployment guide







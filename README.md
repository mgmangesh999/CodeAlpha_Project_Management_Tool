# ⚡ ProjectFlow — Collaborative Project Management Tool

A full-stack Trello/Asana-like tool with real auth, kanban boards, task management, comments, and **Gemini AI assistant**.

---

## 📁 Project Structure

```
projectflow/
├── .env               ← 🔑 Single config file for EVERYTHING
├── README.md
├── backend/
│   ├── package.json
│   └── server.js      ← Express REST API (reads ../.env)
└── frontend/
    ├── package.json
    ├── vite.config.js ← Vite (reads ../.env, forwards to browser)
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx    ← Full React UI
        └── api.js     ← API service layer
```

---

## 🔑 Step 1 — Get Your FREE Gemini API Key

1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key

---

## ⚙️ Step 2 — Edit the Single `.env` (root level)

Open **`.env`** and paste your key:

```env
PORT=5000
JWT_SECRET=projectflow_super_secret_jwt_key_2024
GEMINI_API_KEY=PASTE_YOUR_GEMINI_KEY_HERE
VITE_API_URL=http://localhost:5000/api
```

That's it — **one file configures both backend and frontend.**

---

## 🚀 Step 3 — Install & Run

### Backend
```bash
cd backend
npm install
npm run dev
# API starts at http://localhost:5000
```

### Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
# App opens at http://localhost:3000
```

---

## 🔐 Demo Accounts (pre-seeded)

| Email           | Password  | Role  |
|-----------------|-----------|-------|
| alice@flow.dev  | alice123  | Admin |
| bob@flow.dev    | bob123    | Member|
| cara@flow.dev   | cara123   | Member|

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 Auth | JWT login/register with bcrypt password hashing |
| 📋 Projects | Create group projects with emoji, color, description |
| 👥 Members | Add/remove team members by email |
| 🗂️ Kanban Board | Drag & drop tasks across Backlog → In Progress → Review → Done |
| ✅ Tasks | Create tasks with priority, assignee, due date, tags |
| 💬 Comments | Thread comments on every task, delete your own |
| 🤖 AI Assistant | Gemini AI per-task (break into subtasks, estimate effort, etc.) |
| 🔍 Filters | Filter by assignee, priority, search |
| 📊 Dashboard | Project progress bars, stats, team overview |

---

## 🔄 How the Single `.env` Works

```
projectflow/.env
      │
      ├─► backend/server.js
      │     require("dotenv").config({ path: "../.env" })
      │
      └─► frontend/vite.config.js
            dotenv.config({ path: "../.env" })
            → exposes GEMINI_API_KEY as import.meta.env.VITE_GEMINI_API_KEY
            → exposes VITE_API_URL  as import.meta.env.VITE_API_URL
```

---

## 🌐 API Endpoints

```
POST   /api/auth/register   POST   /api/auth/login
GET    /api/projects        POST   /api/projects
POST   /api/projects/:id/tasks    PUT /api/tasks/:id
POST   /api/tasks/:id/comments    POST /api/ai/ask
```

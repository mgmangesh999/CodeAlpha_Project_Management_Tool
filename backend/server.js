const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// ─── In-Memory Database ────────────────────────────────────────────────────────
const db = {
  users: [
    {
      id: "u1",
      name: "Alice Chen",
      email: "alice@flow.dev",
      password: bcrypt.hashSync("alice123", 10),
      avatar: "AC",
      color: "#6366f1",
      role: "admin",
      createdAt: new Date().toISOString(),
    },
    {
      id: "u2",
      name: "Bob Marsh",
      email: "bob@flow.dev",
      password: bcrypt.hashSync("bob123", 10),
      avatar: "BM",
      color: "#f59e0b",
      role: "member",
      createdAt: new Date().toISOString(),
    },
    {
      id: "u3",
      name: "Cara Wu",
      email: "cara@flow.dev",
      password: bcrypt.hashSync("cara123", 10),
      avatar: "CW",
      color: "#10b981",
      role: "member",
      createdAt: new Date().toISOString(),
    },
  ],
  projects: [
    {
      id: "p1",
      name: "Website Redesign",
      description: "Revamp the company website with a modern design system.",
      emoji: "🌐",
      color: "#6366f1",
      owner: "u1",
      members: ["u1", "u2", "u3"],
      createdAt: new Date().toISOString(),
    },
    {
      id: "p2",
      name: "Mobile App v2",
      description: "Build the next version of our mobile application.",
      emoji: "📱",
      color: "#f59e0b",
      owner: "u1",
      members: ["u1", "u3"],
      createdAt: new Date().toISOString(),
    },
  ],
  tasks: [
    {
      id: "t1",
      projectId: "p1",
      title: "Design new homepage",
      description: "Create wireframes and high-fidelity mockups for the homepage.",
      status: "In Progress",
      priority: "high",
      assignee: "u2",
      dueDate: "2026-05-20",
      tags: ["design", "ui"],
      createdBy: "u1",
      createdAt: new Date().toISOString(),
      comments: [
        { id: "c1", userId: "u1", text: "Let's use Figma for this. I'll share a template.", createdAt: new Date().toISOString() },
        { id: "c2", userId: "u2", text: "Got it! Starting on the wireframes today.", createdAt: new Date().toISOString() },
      ],
    },
    {
      id: "t2",
      projectId: "p1",
      title: "SEO audit and fixes",
      description: "Audit existing SEO, identify gaps, and fix critical issues.",
      status: "Backlog",
      priority: "medium",
      assignee: "u3",
      dueDate: "2026-05-25",
      tags: ["seo", "marketing"],
      createdBy: "u1",
      createdAt: new Date().toISOString(),
      comments: [],
    },
    {
      id: "t3",
      projectId: "p1",
      title: "Set up CI/CD pipeline",
      description: "Configure GitHub Actions for automatic deploys to staging and production.",
      status: "Done",
      priority: "high",
      assignee: "u1",
      dueDate: "2026-05-15",
      tags: ["devops"],
      createdBy: "u1",
      createdAt: new Date().toISOString(),
      comments: [],
    },
    {
      id: "t4",
      projectId: "p2",
      title: "Auth flow redesign",
      description: "Improve login/signup UX with biometric support and social login.",
      status: "Review",
      priority: "high",
      assignee: "u3",
      dueDate: "2026-05-22",
      tags: ["auth", "ux"],
      createdBy: "u1",
      createdAt: new Date().toISOString(),
      comments: [
        { id: "c3", userId: "u3", text: "Ready for review! Check PR #42.", createdAt: new Date().toISOString() },
      ],
    },
    {
      id: "t5",
      projectId: "p2",
      title: "Push notification integration",
      description: "Integrate Firebase Cloud Messaging for push notifications.",
      status: "In Progress",
      priority: "medium",
      assignee: "u1",
      dueDate: "2026-05-28",
      tags: ["mobile", "firebase"],
      createdBy: "u1",
      createdAt: new Date().toISOString(),
      comments: [],
    },
  ],
};

// ─── Auth Middleware ───────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token provided" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

// ─── Helper: safe user (no password) ──────────────────────────────────────────
const safeUser = (u) => ({ id: u.id, name: u.name, email: u.email, avatar: u.avatar, color: u.color, role: u.role, createdAt: u.createdAt });

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "All fields required" });
  if (db.users.find((u) => u.email === email)) return res.status(409).json({ error: "Email already registered" });

  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["#6366f1","#f59e0b","#10b981","#ef4444","#8b5cf6","#ec4899","#06b6d4","#f97316"];
  const user = {
    id: uuidv4(),
    name,
    email,
    password: await bcrypt.hash(password, 10),
    avatar: initials,
    color: colors[Math.floor(Math.random() * colors.length)],
    role: "member",
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: safeUser(user) });
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: safeUser(user) });
});

// GET /api/auth/me
app.get("/api/auth/me", auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(safeUser(user));
});

// ═══════════════════════════════════════════════════════════════════════════════
// USERS ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/users
app.get("/api/users", auth, (req, res) => {
  res.json(db.users.map(safeUser));
});

// ═══════════════════════════════════════════════════════════════════════════════
// PROJECT ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/projects
app.get("/api/projects", auth, (req, res) => {
  const projects = db.projects.filter((p) => p.members.includes(req.user.id));
  res.json(projects);
});

// POST /api/projects
app.post("/api/projects", auth, (req, res) => {
  const { name, description, emoji, color } = req.body;
  if (!name) return res.status(400).json({ error: "Project name required" });
  const project = {
    id: uuidv4(),
    name,
    description: description || "",
    emoji: emoji || "🚀",
    color: color || "#6366f1",
    owner: req.user.id,
    members: [req.user.id],
    createdAt: new Date().toISOString(),
  };
  db.projects.push(project);
  res.status(201).json(project);
});

// GET /api/projects/:id
app.get("/api/projects/:id", auth, (req, res) => {
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (!project.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  res.json(project);
});

// PUT /api/projects/:id
app.put("/api/projects/:id", auth, (req, res) => {
  const idx = db.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  if (db.projects[idx].owner !== req.user.id) return res.status(403).json({ error: "Only owner can edit" });
  const { name, description, emoji, color } = req.body;
  if (name) db.projects[idx].name = name;
  if (description !== undefined) db.projects[idx].description = description;
  if (emoji) db.projects[idx].emoji = emoji;
  if (color) db.projects[idx].color = color;
  res.json(db.projects[idx]);
});

// DELETE /api/projects/:id
app.delete("/api/projects/:id", auth, (req, res) => {
  const idx = db.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  if (db.projects[idx].owner !== req.user.id) return res.status(403).json({ error: "Only owner can delete" });
  db.projects.splice(idx, 1);
  db.tasks = db.tasks.filter((t) => t.projectId !== req.params.id);
  res.json({ success: true });
});

// POST /api/projects/:id/members  — add member by email
app.post("/api/projects/:id/members", auth, (req, res) => {
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (project.owner !== req.user.id) return res.status(403).json({ error: "Only owner can add members" });
  const { email } = req.body;
  const newMember = db.users.find((u) => u.email === email);
  if (!newMember) return res.status(404).json({ error: "User not found" });
  if (project.members.includes(newMember.id)) return res.status(409).json({ error: "Already a member" });
  project.members.push(newMember.id);
  res.json(project);
});

// DELETE /api/projects/:id/members/:userId
app.delete("/api/projects/:id/members/:userId", auth, (req, res) => {
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (project.owner !== req.user.id) return res.status(403).json({ error: "Only owner can remove members" });
  if (project.owner === req.params.userId) return res.status(400).json({ error: "Cannot remove owner" });
  project.members = project.members.filter((m) => m !== req.params.userId);
  res.json(project);
});

// ═══════════════════════════════════════════════════════════════════════════════
// TASK ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/projects/:id/tasks
app.get("/api/projects/:id/tasks", auth, (req, res) => {
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (!project.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  const tasks = db.tasks.filter((t) => t.projectId === req.params.id);
  res.json(tasks);
});

// POST /api/projects/:id/tasks
app.post("/api/projects/:id/tasks", auth, (req, res) => {
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (!project.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  const { title, description, priority, assignee, dueDate, tags } = req.body;
  if (!title) return res.status(400).json({ error: "Title required" });
  const task = {
    id: uuidv4(),
    projectId: req.params.id,
    title,
    description: description || "",
    status: "Backlog",
    priority: priority || "medium",
    assignee: assignee || null,
    dueDate: dueDate || null,
    tags: tags || [],
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    comments: [],
  };
  db.tasks.push(task);
  res.status(201).json(task);
});

// GET /api/tasks/:id
app.get("/api/tasks/:id", auth, (req, res) => {
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  const project = db.projects.find((p) => p.id === task.projectId);
  if (!project?.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  res.json(task);
});

// PUT /api/tasks/:id
app.put("/api/tasks/:id", auth, (req, res) => {
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Task not found" });
  const project = db.projects.find((p) => p.id === db.tasks[idx].projectId);
  if (!project?.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  const { title, description, status, priority, assignee, dueDate, tags } = req.body;
  if (title !== undefined) db.tasks[idx].title = title;
  if (description !== undefined) db.tasks[idx].description = description;
  if (status !== undefined) db.tasks[idx].status = status;
  if (priority !== undefined) db.tasks[idx].priority = priority;
  if (assignee !== undefined) db.tasks[idx].assignee = assignee;
  if (dueDate !== undefined) db.tasks[idx].dueDate = dueDate;
  if (tags !== undefined) db.tasks[idx].tags = tags;
  db.tasks[idx].updatedAt = new Date().toISOString();
  res.json(db.tasks[idx]);
});

// DELETE /api/tasks/:id
app.delete("/api/tasks/:id", auth, (req, res) => {
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Task not found" });
  const project = db.projects.find((p) => p.id === db.tasks[idx].projectId);
  if (db.tasks[idx].createdBy !== req.user.id && project?.owner !== req.user.id)
    return res.status(403).json({ error: "Not authorized" });
  db.tasks.splice(idx, 1);
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════════════════════
// COMMENT ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// POST /api/tasks/:id/comments
app.post("/api/tasks/:id/comments", auth, (req, res) => {
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  const project = db.projects.find((p) => p.id === task.projectId);
  if (!project?.members.includes(req.user.id)) return res.status(403).json({ error: "Access denied" });
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: "Comment text required" });
  const comment = { id: uuidv4(), userId: req.user.id, text: text.trim(), createdAt: new Date().toISOString() };
  task.comments.push(comment);
  res.status(201).json(comment);
});

// DELETE /api/tasks/:id/comments/:commentId
app.delete("/api/tasks/:id/comments/:commentId", auth, (req, res) => {
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  const idx = task.comments.findIndex((c) => c.id === req.params.commentId);
  if (idx === -1) return res.status(404).json({ error: "Comment not found" });
  if (task.comments[idx].userId !== req.user.id) return res.status(403).json({ error: "Not authorized" });
  task.comments.splice(idx, 1);
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════════════════════════
// GEMINI AI ROUTE
// ═══════════════════════════════════════════════════════════════════════════════

// POST /api/ai/ask
app.post("/api/ai/ask", auth, async (req, res) => {
  const { prompt, context } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt required" });
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "your_free_gemini_api_key_here") {
    return res.status(400).json({ error: "Gemini API key not configured. Add it to backend/.env" });
  }
  try {
    const fullPrompt = context ? `${context}\n\nUser question: ${prompt}` : prompt;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: fullPrompt }] }] }),
      }
    );
    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response from Gemini.";
    res.json({ reply: text });
  } catch (err) {
    res.status(500).json({ error: "Failed to reach Gemini API: " + err.message });
  }
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 ProjectFlow API running on http://localhost:${PORT}`);
  console.log(`📋 Endpoints:`);
  console.log(`   POST /api/auth/register`);
  console.log(`   POST /api/auth/login`);
  console.log(`   GET  /api/projects`);
  console.log(`   POST /api/projects`);
  console.log(`   GET  /api/projects/:id/tasks`);
  console.log(`   POST /api/tasks/:id/comments`);
  console.log(`   POST /api/ai/ask`);
  console.log(`\n💡 Demo: alice@flow.dev / alice123\n`);
});

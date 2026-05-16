import { useState, useEffect, useCallback } from "react";
import {
  apiLogin, apiRegister, apiMe, apiUsers,
  apiProjects, apiCreateProject, apiUpdateProject, apiDeleteProject, apiAddMember, apiRemoveMember,
  apiTasks, apiCreateTask, apiUpdateTask, apiDeleteTask,
  apiAddComment, apiDeleteComment,
  apiAsk,
} from "./api.js";

// ─── Constants ─────────────────────────────────────────────────────────────────
const STATUS_COLS = ["Backlog", "In Progress", "Review", "Done"];
const STATUS_COLORS = { "Backlog": "#6b7280", "In Progress": "#6366f1", "Review": "#f59e0b", "Done": "#10b981" };
const PRIORITY_COLORS = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444" };
const PROJECT_COLORS = ["#6366f1","#f59e0b","#10b981","#ef4444","#8b5cf6","#ec4899","#06b6d4","#f97316"];
const EMOJIS = ["🚀","🌐","📱","💡","🎯","🔥","⚡","🛸","🎨","🔬","📊","🏆"];

// ─── Small reusable components ─────────────────────────────────────────────────
function Avatar({ user, size = 32, ring = false }) {
  if (!user) return <div style={{ width: size, height: size, borderRadius: "50%", background: "#2a2f4a", flexShrink: 0 }} />;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: user.color || "#6366f1",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.36, fontWeight: 700, color: "#fff", flexShrink: 0,
      border: ring ? "2px solid #0a0c14" : "none",
      fontFamily: "'DM Mono', monospace", letterSpacing: "-0.02em",
    }}>{user.avatar}</div>
  );
}

function Badge({ label, color }) {
  return (
    <span style={{
      background: color + "20", color, border: `1px solid ${color}40`,
      borderRadius: 5, padding: "2px 7px", fontSize: 11, fontWeight: 600,
      fontFamily: "'DM Mono', monospace", whiteSpace: "nowrap",
    }}>{label}</span>
  );
}

function Spinner() {
  return (
    <div style={{ display: "inline-block", width: 16, height: 16, border: "2px solid #3d4466", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: "0.08em", marginBottom: 5, textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>{label}</label>}
      <input style={{
        width: "100%", background: "#12151f", border: "1px solid #1e2538",
        borderRadius: 9, padding: "10px 13px", color: "#e2e5f0", fontSize: 14, outline: "none",
        transition: "border-color 0.15s",
      }}
        onFocus={e => e.target.style.borderColor = "#6366f1"}
        onBlur={e => e.target.style.borderColor = "#1e2538"}
        {...props}
      />
    </div>
  );
}

function Textarea({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: "0.08em", marginBottom: 5, textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>{label}</label>}
      <textarea style={{
        width: "100%", background: "#12151f", border: "1px solid #1e2538",
        borderRadius: 9, padding: "10px 13px", color: "#e2e5f0", fontSize: 14, outline: "none",
        resize: "vertical", minHeight: 80,
        transition: "border-color 0.15s",
      }}
        onFocus={e => e.target.style.borderColor = "#6366f1"}
        onBlur={e => e.target.style.borderColor = "#1e2538"}
        {...props}
      />
    </div>
  );
}

function Select({ label, options, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: "0.08em", marginBottom: 5, textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>{label}</label>}
      <select style={{
        width: "100%", background: "#12151f", border: "1px solid #1e2538",
        borderRadius: 9, padding: "10px 13px", color: "#e2e5f0", fontSize: 14, outline: "none",
      }} {...props}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function BtnPrimary({ children, loading, ...props }) {
  return (
    <button style={{
      background: "linear-gradient(135deg, #6366f1, #818cf8)",
      color: "#fff", border: "none", borderRadius: 9, padding: "10px 20px",
      fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
      display: "flex", alignItems: "center", gap: 8, opacity: loading ? 0.7 : 1,
    }} {...props}>
      {loading && <Spinner />}{children}
    </button>
  );
}

function BtnGhost({ children, danger, ...props }) {
  return (
    <button style={{
      background: danger ? "#ef444415" : "#1e2538",
      color: danger ? "#ef4444" : "#9ca3af",
      border: `1px solid ${danger ? "#ef444430" : "#2a2f4a"}`,
      borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer",
    }} {...props}>{children}</button>
  );
}

function Modal({ title, onClose, children, width = 480 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#111422", border: "1px solid #1e2538", borderRadius: 18, padding: 28, width, maxWidth: "95vw", maxHeight: "90vh", overflow: "auto", boxShadow: "0 40px 100px rgba(0,0,0,0.8)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 22, lineHeight: 1 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  // Auth state
  const [user, setUser] = useState(null);
  const [authView, setAuthView] = useState("login");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [regForm, setRegForm] = useState({ name: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Data
  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [activeTask, setActiveTask] = useState(null);

  // UI
  const [view, setView] = useState("dashboard"); // dashboard | board
  const [modal, setModal] = useState(null); // null | newProject | newTask | addMember | editProject
  const [drawerTab, setDrawerTab] = useState("details"); // details | ai
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dragTask, setDragTask] = useState(null);
  const [filterAssignee, setFilterAssignee] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [search, setSearch] = useState("");

  // Forms
  const [newProjectForm, setNewProjectForm] = useState({ name: "", description: "", emoji: "🚀", color: "#6366f1" });
  const [newTaskForm, setNewTaskForm] = useState({ title: "", description: "", priority: "medium", assignee: "", dueDate: "", tags: "" });
  const [commentText, setCommentText] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiReply, setAiReply] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState("");

  // ── Bootstrap ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("pf_token");
    if (token) {
      apiMe().then(u => { setUser(u); loadInitial(); }).catch(() => localStorage.removeItem("pf_token"));
    }
  }, []);

  const loadInitial = async () => {
    try {
      const [projs, users] = await Promise.all([apiProjects(), apiUsers()]);
      setProjects(projs);
      setAllUsers(users);
    } catch (e) { console.error(e); }
  };

  const loadTasks = async (projectId) => {
    try { setTasks(await apiTasks(projectId)); } catch (e) { console.error(e); }
  };

  // ── Auth ───────────────────────────────────────────────────────────────────
  const login = async () => {
    setAuthLoading(true); setAuthError("");
    try {
      const { token, user } = await apiLogin(loginForm.email, loginForm.password);
      localStorage.setItem("pf_token", token);
      setUser(user); await loadInitial();
    } catch (e) { setAuthError(e.message); }
    setAuthLoading(false);
  };

  const register = async () => {
    setAuthLoading(true); setAuthError("");
    try {
      const { token, user } = await apiRegister(regForm.name, regForm.email, regForm.password);
      localStorage.setItem("pf_token", token);
      setUser(user); await loadInitial();
    } catch (e) { setAuthError(e.message); }
    setAuthLoading(false);
  };

  const logout = () => {
    localStorage.removeItem("pf_token");
    setUser(null); setProjects([]); setTasks([]); setActiveProject(null); setActiveTask(null);
  };

  // ── Projects ───────────────────────────────────────────────────────────────
  const createProject = async () => {
    if (!newProjectForm.name.trim()) return;
    setFormLoading(true);
    try {
      const p = await apiCreateProject(newProjectForm);
      setProjects(prev => [...prev, p]);
      setModal(null);
      setNewProjectForm({ name: "", description: "", emoji: "🚀", color: "#6366f1" });
    } catch (e) { setError(e.message); }
    setFormLoading(false);
  };

  const deleteProject = async (id) => {
    if (!confirm("Delete this project and all its tasks?")) return;
    try {
      await apiDeleteProject(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      if (activeProject?.id === id) { setActiveProject(null); setView("dashboard"); }
    } catch (e) { setError(e.message); }
  };

  const addMember = async () => {
    if (!memberEmail.trim() || !activeProject) return;
    setFormLoading(true);
    try {
      const updated = await apiAddMember(activeProject.id, memberEmail);
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
      setActiveProject(updated);
      setMemberEmail(""); setModal(null);
    } catch (e) { setError(e.message); }
    setFormLoading(false);
  };

  const removeMember = async (userId) => {
    if (!activeProject) return;
    try {
      const updated = await apiRemoveMember(activeProject.id, userId);
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
      setActiveProject(updated);
    } catch (e) { setError(e.message); }
  };

  // ── Tasks ──────────────────────────────────────────────────────────────────
  const createTask = async () => {
    if (!newTaskForm.title.trim() || !activeProject) return;
    setFormLoading(true);
    try {
      const t = await apiCreateTask(activeProject.id, {
        ...newTaskForm,
        tags: newTaskForm.tags.split(",").map(x => x.trim()).filter(Boolean),
      });
      setTasks(prev => [...prev, t]);
      setModal(null);
      setNewTaskForm({ title: "", description: "", priority: "medium", assignee: "", dueDate: "", tags: "" });
    } catch (e) { setError(e.message); }
    setFormLoading(false);
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      const updated = await apiUpdateTask(taskId, { status });
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      if (activeTask?.id === taskId) setActiveTask(updated);
    } catch (e) { console.error(e); }
  };

  const deleteTask = async (taskId) => {
    if (!confirm("Delete this task?")) return;
    try {
      await apiDeleteTask(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      setActiveTask(null);
    } catch (e) { setError(e.message); }
  };

  // ── Comments ───────────────────────────────────────────────────────────────
  const addComment = async () => {
    if (!commentText.trim() || !activeTask) return;
    try {
      const c = await apiAddComment(activeTask.id, commentText);
      const updated = { ...activeTask, comments: [...activeTask.comments, c] };
      setActiveTask(updated);
      setTasks(prev => prev.map(t => t.id === activeTask.id ? updated : t));
      setCommentText("");
    } catch (e) { setError(e.message); }
  };

  const deleteComment = async (commentId) => {
    if (!activeTask) return;
    try {
      await apiDeleteComment(activeTask.id, commentId);
      const updated = { ...activeTask, comments: activeTask.comments.filter(c => c.id !== commentId) };
      setActiveTask(updated);
      setTasks(prev => prev.map(t => t.id === activeTask.id ? updated : t));
    } catch (e) { setError(e.message); }
  };

  // ── AI ─────────────────────────────────────────────────────────────────────
  const askAI = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true); setAiReply("");
    const context = activeTask
      ? `You are a helpful project management AI assistant.\nTask: "${activeTask.title}"\nDescription: ${activeTask.description}\nStatus: ${activeTask.status}\nPriority: ${activeTask.priority}`
      : `You are a helpful project management AI assistant.${activeProject ? ` Project: "${activeProject.name}"` : ""}`;
    try {
      const { reply } = await apiAsk(aiPrompt, context);
      setAiReply(reply);
    } catch (e) { setAiReply("Error: " + e.message); }
    setAiLoading(false);
  };

  // ── Board helpers ──────────────────────────────────────────────────────────
  const onDrop = (status) => {
    if (!dragTask) return;
    updateTaskStatus(dragTask.id, status);
    setDragTask(null);
  };

  const filteredTasks = (status) =>
    tasks.filter(t => {
      if (t.status !== status) return false;
      if (filterAssignee !== "all" && t.assignee !== filterAssignee) return false;
      if (filterPriority !== "all" && t.priority !== filterPriority) return false;
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });

  const getUser = (id) => allUsers.find(u => u.id === id);
  const projMembers = (proj) => (proj?.members || []).map(id => getUser(id)).filter(Boolean);

  // ─────────────────────────────────────────────────────────────────────────────
  // STYLES
  // ─────────────────────────────────────────────────────────────────────────────
  const css = {
    root: { fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#0a0c14", color: "#e2e5f0", display: "flex" },
    sidebar: {
      width: sidebarOpen ? 250 : 0, flexShrink: 0,
      background: "#0d0f1a", borderRight: "1px solid #151825",
      display: "flex", flexDirection: "column", overflow: "hidden",
      transition: "width 0.2s cubic-bezier(.4,0,.2,1)",
    },
    sidebarInner: { width: 250, display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" },
    main: { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 },
    topbar: {
      height: 58, borderBottom: "1px solid #151825", background: "#0d0f1a",
      display: "flex", alignItems: "center", padding: "0 20px", gap: 12, flexShrink: 0,
    },
    content: { flex: 1, overflow: "auto", padding: "24px 28px" },
    card: { background: "#111422", border: "1px solid #1a1e2e", borderRadius: 14, padding: 18 },
    boardCol: {
      background: "#0d0f1a", border: "1px solid #151825", borderRadius: 14,
      padding: 14, minWidth: 265, maxWidth: 265, display: "flex", flexDirection: "column", gap: 10, minHeight: 480,
    },
    taskCard: {
      background: "#111422", border: "1px solid #1a1e2e", borderRadius: 11,
      padding: 13, cursor: "pointer", transition: "border-color 0.15s, transform 0.1s",
    },
    drawer: {
      width: 500, background: "#0d0f1a", borderLeft: "1px solid #151825",
      display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden",
    },
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // AUTH SCREENS
  // ─────────────────────────────────────────────────────────────────────────────
  if (!user) {
    const isLogin = authView === "login";
    return (
      <div style={{ minHeight: "100vh", background: "#0a0c14", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <style>{`
          @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
          .auth-bg-orb { position:fixed; border-radius:50%; filter:blur(80px); opacity:0.12; pointer-events:none; }
        `}</style>
        <div className="auth-bg-orb" style={{ width: 400, height: 400, background: "#6366f1", top: -100, left: -100 }} />
        <div className="auth-bg-orb" style={{ width: 300, height: 300, background: "#f59e0b", bottom: -80, right: -80 }} />

        <div style={{ background: "#111422", border: "1px solid #1a1e2e", borderRadius: 22, padding: "44px 40px", width: 420, boxShadow: "0 40px 120px rgba(0,0,0,0.7)", position: "relative", zIndex: 1 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
            <div style={{ width: 46, height: 46, borderRadius: 13, background: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, animation: "float 3s ease-in-out infinite" }}>⚡</div>
            <div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" }}>ProjectFlow</div>
              <div style={{ fontSize: 12, color: "#4b5563" }}>{isLogin ? "Sign in to your workspace" : "Create your account"}</div>
            </div>
          </div>

          {isLogin ? (
            <>
              <Input label="Email" type="email" placeholder="alice@flow.dev" value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))} onKeyDown={e => e.key === "Enter" && login()} />
              <Input label="Password" type="password" placeholder="••••••••" value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && login()} />
            </>
          ) : (
            <>
              <Input label="Full Name" placeholder="Jane Smith" value={regForm.name} onChange={e => setRegForm(f => ({ ...f, name: e.target.value }))} />
              <Input label="Email" type="email" placeholder="jane@company.com" value={regForm.email} onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))} />
              <Input label="Password" type="password" placeholder="Min 6 characters" value={regForm.password} onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && register()} />
            </>
          )}

          {authError && <div style={{ background: "#ef444418", border: "1px solid #ef444430", borderRadius: 8, padding: "10px 14px", color: "#f87171", fontSize: 13, marginBottom: 14 }}>{authError}</div>}

          <BtnPrimary loading={authLoading} style={{ width: "100%", justifyContent: "center", padding: "13px 0", fontSize: 15 }}
            onClick={isLogin ? login : register}>
            {isLogin ? "Sign in →" : "Create account →"}
          </BtnPrimary>

          <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "#4b5563" }}>
            {isLogin ? "No account? " : "Have an account? "}
            <span style={{ color: "#818cf8", cursor: "pointer", fontWeight: 700 }}
              onClick={() => { setAuthView(isLogin ? "register" : "login"); setAuthError(""); }}>
              {isLogin ? "Create one" : "Sign in"}
            </span>
          </div>

          {isLogin && (
            <div style={{ marginTop: 20, background: "#0d0f1a", borderRadius: 10, padding: 14, fontSize: 12, color: "#4b5563", lineHeight: 1.7 }}>
              <strong style={{ color: "#6b7280" }}>Demo credentials</strong><br />
              alice@flow.dev / alice123<br />
              bob@flow.dev / bob123 &nbsp;·&nbsp; cara@flow.dev / cara123
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // MAIN APP SHELL
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={css.root}>
      <style>{`
        .task-card:hover { border-color: #6366f140 !important; }
        .sidebar-item:hover { background: #151825 !important; color: #e2e5f0 !important; }
        .proj-card:hover { border-color: #6366f140 !important; transform: translateY(-2px); }
        .icon-btn:hover { background: #1e2538 !important; }
        @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
      `}</style>

      {/* ── SIDEBAR ── */}
      <div style={css.sidebar}>
        <div style={css.sidebarInner}>
          {/* Logo */}
          <div style={{ padding: "18px 16px 14px", borderBottom: "1px solid #151825", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>⚡</div>
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 16, color: "#fff", letterSpacing: "-0.3px" }}>ProjectFlow</span>
          </div>

          {/* Nav */}
          <div style={{ padding: "10px 8px" }}>
            <div className="sidebar-item" onClick={() => { setView("dashboard"); setActiveProject(null); setActiveTask(null); }}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 9, cursor: "pointer", color: view === "dashboard" ? "#818cf8" : "#6b7280", background: view === "dashboard" ? "#6366f115" : "transparent", fontSize: 14, fontWeight: 600, transition: "all 0.15s", marginBottom: 2 }}>
              <span>⊞</span> Dashboard
            </div>
          </div>

          {/* Projects list */}
          <div style={{ padding: "0 8px", flex: 1, overflow: "auto" }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#374151", letterSpacing: "0.1em", textTransform: "uppercase", padding: "8px 12px 6px", fontFamily: "'DM Mono', monospace" }}>Projects</div>
            {projects.map(p => (
              <div key={p.id} className="sidebar-item"
                onClick={() => { setActiveProject(p); setView("board"); setActiveTask(null); loadTasks(p.id); }}
                style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 12px", borderRadius: 9, cursor: "pointer", color: activeProject?.id === p.id ? "#e2e5f0" : "#6b7280", background: activeProject?.id === p.id ? "#1a1e2e" : "transparent", fontSize: 13, fontWeight: 500, transition: "all 0.15s", marginBottom: 1 }}>
                <span style={{ fontSize: 15 }}>{p.emoji}</span>
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                {activeProject?.id === p.id && <div style={{ width: 6, height: 6, borderRadius: "50%", background: p.color, flexShrink: 0 }} />}
              </div>
            ))}
            <div className="sidebar-item"
              onClick={() => setModal("newProject")}
              style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 12px", borderRadius: 9, cursor: "pointer", color: "#374151", fontSize: 13, marginTop: 4, transition: "all 0.15s" }}>
              <span>+</span> New project
            </div>
          </div>

          {/* User */}
          <div style={{ padding: 12, borderTop: "1px solid #151825" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar user={user} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#d1d5db", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
                <div style={{ fontSize: 11, color: "#374151", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</div>
              </div>
              <button className="icon-btn" onClick={logout} style={{ background: "none", border: "none", color: "#374151", cursor: "pointer", borderRadius: 7, padding: 6, fontSize: 15 }} title="Logout">⏻</button>
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={css.main}>
        {/* Topbar */}
        <div style={css.topbar}>
          <button className="icon-btn" onClick={() => setSidebarOpen(o => !o)}
            style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", borderRadius: 7, padding: "5px 8px", fontSize: 18 }}>☰</button>

          {view === "board" && activeProject && (
            <>
              <span style={{ color: "#374151", fontSize: 14 }}>⌂</span>
              <span style={{ color: "#374151", fontSize: 14 }} onClick={() => { setView("dashboard"); setActiveProject(null); setActiveTask(null); }} className="sidebar-item" style={{ cursor: "pointer", fontSize: 13, color: "#6b7280" }}>Dashboard</span>
              <span style={{ color: "#2a2f4a" }}>/</span>
              <span style={{ fontSize: 15 }}>{activeProject.emoji}</span>
              <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 15, color: "#e2e5f0" }}>{activeProject.name}</span>
            </>
          )}

          {view === "dashboard" && (
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 16, color: "#e2e5f0" }}>Dashboard</span>
          )}

          <div style={{ flex: 1 }} />

          {/* Search */}
          {view === "board" && (
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#374151", fontSize: 14 }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…"
                style={{ background: "#12151f", border: "1px solid #1e2538", borderRadius: 8, padding: "7px 12px 7px 30px", color: "#e2e5f0", fontSize: 13, outline: "none", width: 180 }} />
            </div>
          )}

          {view === "board" && activeProject && (
            <>
              {/* Filter assignee */}
              <select value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}
                style={{ background: "#12151f", border: "1px solid #1e2538", borderRadius: 8, padding: "7px 10px", color: "#9ca3af", fontSize: 12, outline: "none" }}>
                <option value="all">All members</option>
                {projMembers(activeProject).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              {/* Filter priority */}
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
                style={{ background: "#12151f", border: "1px solid #1e2538", borderRadius: 8, padding: "7px 10px", color: "#9ca3af", fontSize: 12, outline: "none" }}>
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <BtnPrimary onClick={() => setModal("newTask")} style={{ padding: "7px 14px", fontSize: 13 }}>+ Task</BtnPrimary>
              <BtnGhost onClick={() => setModal("addMember")} style={{ padding: "7px 12px", fontSize: 12 }}>+ Member</BtnGhost>
            </>
          )}
        </div>

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          {/* ── DASHBOARD ── */}
          {view === "dashboard" && (
            <div style={css.content}>
              {/* Stats */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
                {[
                  { label: "Projects", value: projects.length, icon: "⊞", color: "#6366f1" },
                  { label: "Total Tasks", value: tasks.length, icon: "✓", color: "#10b981" },
                  { label: "Team Members", value: allUsers.length, icon: "◉", color: "#f59e0b" },
                  { label: "In Progress", value: tasks.filter(t => t.status === "In Progress").length, icon: "◈", color: "#8b5cf6" },
                ].map(s => (
                  <div key={s.label} style={{ ...css.card, display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 11, background: s.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: s.color }}>{s.icon}</div>
                    <div>
                      <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, color: "#fff" }}>{s.value}</div>
                      <div style={{ fontSize: 12, color: "#4b5563" }}>{s.label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Projects grid */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff" }}>Your Projects</h2>
                <BtnPrimary onClick={() => setModal("newProject")} style={{ padding: "7px 16px", fontSize: 13 }}>+ New Project</BtnPrimary>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                {projects.map(p => {
                  const ptasks = tasks.filter(t => t.projectId === p.id);
                  const done = ptasks.filter(t => t.status === "Done").length;
                  const pct = ptasks.length ? Math.round(done / ptasks.length * 100) : 0;
                  return (
                    <div key={p.id} className="proj-card"
                      style={{ ...css.card, cursor: "pointer", transition: "all 0.18s", borderTop: `3px solid ${p.color}`, position: "relative" }}
                      onClick={() => { setActiveProject(p); setView("board"); loadTasks(p.id); }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 24 }}>{p.emoji}</span>
                          <div>
                            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 15, color: "#fff" }}>{p.name}</div>
                            <div style={{ fontSize: 11, color: "#374151" }}>{p.members.length} member{p.members.length !== 1 ? "s" : ""}</div>
                          </div>
                        </div>
                        {p.owner === user.id && (
                          <button onClick={e => { e.stopPropagation(); deleteProject(p.id); }}
                            style={{ background: "none", border: "none", color: "#374151", cursor: "pointer", fontSize: 15, padding: 2 }}>🗑</button>
                        )}
                      </div>
                      {p.description && <div style={{ fontSize: 13, color: "#4b5563", marginBottom: 12, lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{p.description}</div>}
                      {/* Progress */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#374151", marginBottom: 5 }}>
                          <span>Progress</span><span style={{ color: p.color, fontWeight: 700 }}>{pct}%</span>
                        </div>
                        <div style={{ height: 4, background: "#1a1e2e", borderRadius: 2 }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: p.color, borderRadius: 2, transition: "width 0.5s" }} />
                        </div>
                      </div>
                      {/* Member avatars */}
                      <div style={{ display: "flex", alignItems: "center", gap: -4 }}>
                        {projMembers(p).slice(0, 5).map((u, i) => (
                          <div key={u.id} style={{ marginLeft: i > 0 ? -8 : 0 }}><Avatar user={u} size={24} ring /></div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {projects.length === 0 && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 60, color: "#374151" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>⊞</div>
                    <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 700, color: "#4b5563", marginBottom: 8 }}>No projects yet</div>
                    <div style={{ fontSize: 14, marginBottom: 20 }}>Create your first project to get started</div>
                    <BtnPrimary onClick={() => setModal("newProject")}>+ Create Project</BtnPrimary>
                  </div>
                )}
              </div>

              {/* Team */}
              {allUsers.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 14 }}>Team</h2>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                    {allUsers.map(u => (
                      <div key={u.id} style={{ ...css.card, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px" }}>
                        <Avatar user={u} size={38} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: "#e2e5f0" }}>{u.name}</div>
                          <div style={{ fontSize: 12, color: "#374151" }}>{u.email}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── BOARD VIEW ── */}
          {view === "board" && activeProject && (
            <>
              {/* Kanban columns */}
              <div style={{ flex: 1, overflow: "auto", padding: "20px 24px", display: "flex", gap: 16, alignItems: "flex-start" }}>
                {STATUS_COLS.map(status => {
                  const colTasks = filteredTasks(status);
                  const colColor = STATUS_COLORS[status];
                  return (
                    <div key={status} style={css.boardCol}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => onDrop(status)}>
                      {/* Column header */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: colColor }} />
                          <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 13, color: "#9ca3af" }}>{status.toUpperCase()}</span>
                          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, background: "#1a1e2e", color: "#4b5563", borderRadius: 5, padding: "1px 6px" }}>{colTasks.length}</span>
                        </div>
                      </div>

                      {/* Task cards */}
                      {colTasks.map(task => {
                        const assigneeUser = getUser(task.assignee);
                        return (
                          <div key={task.id} className="task-card"
                            style={css.taskCard}
                            draggable
                            onDragStart={() => setDragTask(task)}
                            onDragEnd={() => setDragTask(null)}
                            onClick={() => { setActiveTask(task); setAiReply(""); setDrawerTab("details"); }}>
                            {/* Priority + tags */}
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
                              <Badge label={task.priority} color={PRIORITY_COLORS[task.priority]} />
                              {task.tags?.slice(0, 2).map(tag => <Badge key={tag} label={tag} color="#374151" />)}
                            </div>
                            <div style={{ fontWeight: 600, fontSize: 14, color: "#d1d5db", marginBottom: 8, lineHeight: 1.4 }}>{task.title}</div>
                            {task.description && <div style={{ fontSize: 12, color: "#374151", marginBottom: 10, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", lineHeight: 1.5 }}>{task.description}</div>}
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                {assigneeUser && <Avatar user={assigneeUser} size={22} />}
                                {task.dueDate && <span style={{ fontSize: 11, color: "#374151", fontFamily: "'DM Mono', monospace" }}>📅 {task.dueDate}</span>}
                              </div>
                              {task.comments?.length > 0 && (
                                <span style={{ fontSize: 11, color: "#374151" }}>💬 {task.comments.length}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Empty state */}
                      {colTasks.length === 0 && (
                        <div style={{ border: "1px dashed #1a1e2e", borderRadius: 10, padding: "20px 12px", textAlign: "center", color: "#2a2f4a", fontSize: 12 }}>
                          Drop tasks here
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* ── TASK DRAWER ── */}
              {activeTask && (
                <div style={{ ...css.drawer, animation: "slideIn 0.2s ease" }}>
                  {/* Drawer header */}
                  <div style={{ padding: "16px 20px", borderBottom: "1px solid #151825", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 16, color: "#fff", lineHeight: 1.3 }}>{activeTask.title}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <Badge label={activeTask.status} color={STATUS_COLORS[activeTask.status]} />
                        <Badge label={activeTask.priority} color={PRIORITY_COLORS[activeTask.priority]} />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <BtnGhost danger onClick={() => deleteTask(activeTask.id)} style={{ padding: "5px 10px", fontSize: 13 }}>🗑</BtnGhost>
                      <button onClick={() => setActiveTask(null)} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 20, padding: 4 }}>×</button>
                    </div>
                  </div>

                  {/* Tab nav */}
                  <div style={{ display: "flex", borderBottom: "1px solid #151825" }}>
                    {["details", "ai"].map(tab => (
                      <button key={tab} onClick={() => setDrawerTab(tab)}
                        style={{ flex: 1, padding: "11px 0", background: "none", border: "none", color: drawerTab === tab ? "#818cf8" : "#4b5563", fontWeight: 600, fontSize: 13, cursor: "pointer", borderBottom: drawerTab === tab ? "2px solid #6366f1" : "2px solid transparent", textTransform: "capitalize" }}>
                        {tab === "ai" ? "🤖 AI Assistant" : "📋 Details"}
                      </button>
                    ))}
                  </div>

                  <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
                    {drawerTab === "details" && (
                      <>
                        {/* Status selector */}
                        <div style={{ marginBottom: 18 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>Move to</div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {STATUS_COLS.map(s => (
                              <button key={s} onClick={() => updateTaskStatus(activeTask.id, s)}
                                style={{ padding: "5px 12px", borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${activeTask.status === s ? STATUS_COLORS[s] : "#1a1e2e"}`, background: activeTask.status === s ? STATUS_COLORS[s] + "20" : "transparent", color: activeTask.status === s ? STATUS_COLORS[s] : "#4b5563", transition: "all 0.15s" }}>
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Meta */}
                        <div style={{ ...css.card, marginBottom: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                          <div>
                            <div style={{ fontSize: 11, color: "#374151", marginBottom: 4, fontFamily: "'DM Mono', monospace" }}>ASSIGNEE</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                              <Avatar user={getUser(activeTask.assignee)} size={24} />
                              <span style={{ fontSize: 13, color: "#9ca3af" }}>{getUser(activeTask.assignee)?.name || "Unassigned"}</span>
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: "#374151", marginBottom: 4, fontFamily: "'DM Mono', monospace" }}>DUE DATE</div>
                            <span style={{ fontSize: 13, color: "#9ca3af" }}>{activeTask.dueDate || "—"}</span>
                          </div>
                          <div style={{ gridColumn: "1/-1" }}>
                            <div style={{ fontSize: 11, color: "#374151", marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>TAGS</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                              {activeTask.tags?.map(t => <Badge key={t} label={t} color="#374151" />) || <span style={{ color: "#374151", fontSize: 13 }}>—</span>}
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        {activeTask.description && (
                          <div style={{ marginBottom: 20 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>Description</div>
                            <div style={{ fontSize: 14, color: "#9ca3af", lineHeight: 1.6 }}>{activeTask.description}</div>
                          </div>
                        )}

                        {/* Comments */}
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: 12 }}>Comments ({activeTask.comments?.length || 0})</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
                            {activeTask.comments?.map(c => {
                              const cu = getUser(c.userId);
                              return (
                                <div key={c.id} style={{ display: "flex", gap: 10 }}>
                                  <Avatar user={cu} size={28} />
                                  <div style={{ flex: 1, background: "#12151f", borderRadius: 10, padding: "10px 12px", border: "1px solid #1a1e2e" }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                                      <span style={{ fontSize: 12, fontWeight: 700, color: "#9ca3af" }}>{cu?.name}</span>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <span style={{ fontSize: 11, color: "#374151", fontFamily: "'DM Mono', monospace" }}>{new Date(c.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                                        {c.userId === user.id && (
                                          <button onClick={() => deleteComment(c.id)} style={{ background: "none", border: "none", color: "#374151", cursor: "pointer", fontSize: 13 }}>×</button>
                                        )}
                                      </div>
                                    </div>
                                    <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.5 }}>{c.text}</div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {/* Comment input */}
                          <div style={{ display: "flex", gap: 9, alignItems: "flex-end" }}>
                            <Avatar user={user} size={28} />
                            <div style={{ flex: 1 }}>
                              <textarea value={commentText} onChange={e => setCommentText(e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addComment(); } }}
                                placeholder="Write a comment…  (Enter to send)"
                                rows={2}
                                style={{ width: "100%", background: "#12151f", border: "1px solid #1e2538", borderRadius: 9, padding: "9px 12px", color: "#e2e5f0", fontSize: 13, outline: "none", resize: "none" }} />
                            </div>
                            <BtnPrimary onClick={addComment} style={{ padding: "9px 14px", fontSize: 13 }}>Send</BtnPrimary>
                          </div>
                        </div>
                      </>
                    )}

                    {drawerTab === "ai" && (
                      <div>
                        <div style={{ marginBottom: 16, padding: 14, background: "#12151f", borderRadius: 11, border: "1px solid #1a1e2e", fontSize: 13, color: "#4b5563", lineHeight: 1.6 }}>
                          🤖 <strong style={{ color: "#818cf8" }}>Gemini AI</strong> can help you write task descriptions, suggest next steps, estimate effort, draft subtasks, and more. Context about this task is automatically sent.
                        </div>

                        <Textarea label="Ask Gemini AI" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
                          placeholder="e.g. Break this task into subtasks, estimate time, suggest an approach…"
                          style={{ minHeight: 90 }} />

                        {/* Quick prompts */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                          {["Break into subtasks", "Estimate effort", "Suggest approach", "Write acceptance criteria"].map(q => (
                            <button key={q} onClick={() => setAiPrompt(q)}
                              style={{ background: "#12151f", border: "1px solid #1e2538", borderRadius: 7, padding: "5px 10px", fontSize: 12, color: "#6b7280", cursor: "pointer" }}>{q}</button>
                          ))}
                        </div>

                        <BtnPrimary loading={aiLoading} onClick={askAI} style={{ marginBottom: 18 }}>Ask Gemini →</BtnPrimary>

                        {aiReply && (
                          <div style={{ background: "#12151f", border: "1px solid #6366f130", borderRadius: 11, padding: 16, animation: "fadeIn 0.3s ease" }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#6366f1", letterSpacing: "0.08em", fontFamily: "'DM Mono', monospace", marginBottom: 10 }}>GEMINI RESPONSE</div>
                            <div style={{ fontSize: 13, color: "#9ca3af", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{aiReply}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────
           MODALS
      ───────────────────────────────────────────────────────────────────────── */}

      {/* New Project */}
      {modal === "newProject" && (
        <Modal title="Create Project" onClose={() => setModal(null)}>
          {/* Emoji picker */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: "0.08em", marginBottom: 8, textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>EMOJI</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {EMOJIS.map(e => (
                <button key={e} onClick={() => setNewProjectForm(f => ({ ...f, emoji: e }))}
                  style={{ width: 36, height: 36, borderRadius: 8, border: `1px solid ${newProjectForm.emoji === e ? "#6366f1" : "#1e2538"}`, background: newProjectForm.emoji === e ? "#6366f120" : "#12151f", fontSize: 18, cursor: "pointer" }}>{e}</button>
              ))}
            </div>
          </div>
          {/* Color picker */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: "0.08em", marginBottom: 8, textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>COLOR</label>
            <div style={{ display: "flex", gap: 8 }}>
              {PROJECT_COLORS.map(c => (
                <button key={c} onClick={() => setNewProjectForm(f => ({ ...f, color: c }))}
                  style={{ width: 28, height: 28, borderRadius: "50%", background: c, border: newProjectForm.color === c ? "3px solid #fff" : "3px solid transparent", cursor: "pointer" }} />
              ))}
            </div>
          </div>
          <Input label="Project Name" placeholder="Website Redesign" value={newProjectForm.name} onChange={e => setNewProjectForm(f => ({ ...f, name: e.target.value }))} />
          <Textarea label="Description (optional)" placeholder="What is this project about?" value={newProjectForm.description} onChange={e => setNewProjectForm(f => ({ ...f, description: e.target.value }))} />
          {error && <div style={{ color: "#f87171", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <BtnGhost onClick={() => setModal(null)}>Cancel</BtnGhost>
            <BtnPrimary loading={formLoading} onClick={createProject}>Create Project</BtnPrimary>
          </div>
        </Modal>
      )}

      {/* New Task */}
      {modal === "newTask" && activeProject && (
        <Modal title="Create Task" onClose={() => setModal(null)}>
          <Input label="Task Title" placeholder="Implement login flow" value={newTaskForm.title} onChange={e => setNewTaskForm(f => ({ ...f, title: e.target.value }))} />
          <Textarea label="Description" placeholder="Describe what needs to be done…" value={newTaskForm.description} onChange={e => setNewTaskForm(f => ({ ...f, description: e.target.value }))} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Select label="Priority" value={newTaskForm.priority} onChange={e => setNewTaskForm(f => ({ ...f, priority: e.target.value }))}
              options={[{ value: "low", label: "🟢 Low" }, { value: "medium", label: "🟡 Medium" }, { value: "high", label: "🔴 High" }]} />
            <Select label="Assignee" value={newTaskForm.assignee} onChange={e => setNewTaskForm(f => ({ ...f, assignee: e.target.value }))}
              options={[{ value: "", label: "Unassigned" }, ...projMembers(activeProject).map(u => ({ value: u.id, label: u.name }))]} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Input label="Due Date" type="date" value={newTaskForm.dueDate} onChange={e => setNewTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
            <Input label="Tags (comma separated)" placeholder="design, ui, frontend" value={newTaskForm.tags} onChange={e => setNewTaskForm(f => ({ ...f, tags: e.target.value }))} />
          </div>
          {error && <div style={{ color: "#f87171", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <BtnGhost onClick={() => setModal(null)}>Cancel</BtnGhost>
            <BtnPrimary loading={formLoading} onClick={createTask}>Create Task</BtnPrimary>
          </div>
        </Modal>
      )}

      {/* Add Member */}
      {modal === "addMember" && activeProject && (
        <Modal title="Manage Members" onClose={() => setModal(null)} width={440}>
          {/* Current members */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: 10 }}>Current Members</div>
            {projMembers(activeProject).map(u => (
              <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #1a1e2e" }}>
                <Avatar user={u} size={32} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#d1d5db" }}>{u.name}</div>
                  <div style={{ fontSize: 11, color: "#374151" }}>{u.email}</div>
                </div>
                {activeProject.owner === u.id
                  ? <Badge label="owner" color="#6366f1" />
                  : activeProject.owner === user.id && (
                    <BtnGhost danger onClick={() => removeMember(u.id)} style={{ padding: "4px 10px", fontSize: 12 }}>Remove</BtnGhost>
                  )
                }
              </div>
            ))}
          </div>
          {/* Add by email */}
          {activeProject.owner === user.id && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>Add Member by Email</div>
              <div style={{ display: "flex", gap: 9 }}>
                <input value={memberEmail} onChange={e => setMemberEmail(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addMember()}
                  placeholder="user@company.com"
                  style={{ flex: 1, background: "#12151f", border: "1px solid #1e2538", borderRadius: 9, padding: "10px 13px", color: "#e2e5f0", fontSize: 14, outline: "none" }} />
                <BtnPrimary loading={formLoading} onClick={addMember}>Add</BtnPrimary>
              </div>
              {error && <div style={{ color: "#f87171", fontSize: 13, marginTop: 10 }}>{error}</div>}
            </>
          )}
        </Modal>
      )}

      {/* Global error toast */}
      {error && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#ef444420", border: "1px solid #ef444440", borderRadius: 10, padding: "12px 18px", color: "#f87171", fontSize: 13, zIndex: 999, display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
          {error}
          <button onClick={() => setError("")} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 16 }}>×</button>
        </div>
      )}
    </div>
  );
}

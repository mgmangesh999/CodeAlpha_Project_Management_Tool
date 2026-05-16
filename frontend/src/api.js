const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function getToken() {
  return localStorage.getItem("pf_token");
}

async function req(method, path, body) {
  const opts = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(BASE + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// Auth
export const apiLogin = (email, password) => req("POST", "/auth/login", { email, password });
export const apiRegister = (name, email, password) => req("POST", "/auth/register", { name, email, password });
export const apiMe = () => req("GET", "/auth/me");

// Users
export const apiUsers = () => req("GET", "/users");

// Projects
export const apiProjects = () => req("GET", "/projects");
export const apiCreateProject = (data) => req("POST", "/projects", data);
export const apiUpdateProject = (id, data) => req("PUT", `/projects/${id}`, data);
export const apiDeleteProject = (id) => req("DELETE", `/projects/${id}`);
export const apiAddMember = (id, email) => req("POST", `/projects/${id}/members`, { email });
export const apiRemoveMember = (id, userId) => req("DELETE", `/projects/${id}/members/${userId}`);

// Tasks
export const apiTasks = (projectId) => req("GET", `/projects/${projectId}/tasks`);
export const apiCreateTask = (projectId, data) => req("POST", `/projects/${projectId}/tasks`, data);
export const apiUpdateTask = (id, data) => req("PUT", `/tasks/${id}`, data);
export const apiDeleteTask = (id) => req("DELETE", `/tasks/${id}`);

// Comments
export const apiAddComment = (taskId, text) => req("POST", `/tasks/${taskId}/comments`, { text });
export const apiDeleteComment = (taskId, commentId) => req("DELETE", `/tasks/${taskId}/comments/${commentId}`);

// Gemini AI
export const apiAsk = (prompt, context) => req("POST", "/ai/ask", { prompt, context });

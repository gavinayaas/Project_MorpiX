const API = "/api/auth";

export async function registerUser(name, email, password) {
  return authRequest("/register", { name, email, password });
}

export async function loginUser(email, password) {
  return authRequest("/login", { email, password });
}

async function authRequest(endpoint, body) {
  const response = await fetch(`${API}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Authentication failed.");
  }

  return data;
}

export function saveSession(data, remember = true) {
  const storage = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;

  other.removeItem("morphixToken");
  other.removeItem("morphixUser");

  storage.setItem("morphixToken", data.access_token);
  storage.setItem("morphixUser", JSON.stringify(data.user));
}

export function getToken() {
  return localStorage.getItem("morphixToken") ||
    sessionStorage.getItem("morphixToken");
}

export function logout() {
  localStorage.removeItem("morphixToken");
  localStorage.removeItem("morphixUser");
  sessionStorage.removeItem("morphixToken");
  sessionStorage.removeItem("morphixUser");
}

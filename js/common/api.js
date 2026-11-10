const API_BASE_URL = "http://localhost:3000";

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error("Unable to reach the LibBrigade server. Check your connection and try again.");
  }

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { error: "The server returned an invalid response." };
    }
  }

  if (!response.ok) {
    const error = new Error(data?.error || "Something went wrong.");
    error.status = response.status;

    if (response.status === 401 && endpoint !== "/api/auth/login") {
      clearAuthSession();
      if (!window.location.pathname.endsWith("/pages/auth/login.html")) {
        redirectToLogin("session");
      }
    }

    throw error;
  }

  return data;
}

async function checkBackendConnection() {
  try {
    const data = await apiRequest("/api/health");
    console.log("Backend connected:", data.message);
    return true;
  } catch (error) {
    console.error("Backend connection failed:", error.message);
    return false;
  }
}

const API_BASE_URL = "http://localhost:3000";

async function apiRequest(endpoint, options = {}) {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    return data;
  } catch (error) {
    console.error("API Error:", error.message);
    throw error;
  }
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
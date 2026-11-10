const loginForm = document.getElementById("loginForm");
const institutionalIdInput = document.getElementById("institutionalId");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginMessage = document.getElementById("loginMessage");
const institutionalIdError = document.getElementById("institutionalIdError");
const passwordError = document.getElementById("passwordError");
const forgotPassword = document.getElementById("forgotPassword");

// SHOW / HIDE PASSWORD

togglePassword?.addEventListener("click", function () {
  if (passwordInput.type === "password") {
    passwordInput.type = "text";
    togglePassword.textContent = "🙈";
  } else {
    passwordInput.type = "password";
    togglePassword.textContent = "👁";
  }
});

// CLEAR OLD ERRORS

function clearErrors() {
  institutionalIdError.textContent = "";
  passwordError.textContent = "";

  institutionalIdError.classList.remove("show");
  passwordError.classList.remove("show");

  loginMessage.textContent = "";
  loginMessage.className = "login-message";
}

// SHOW ERROR

function showError(element, message) {
  element.textContent = message;
  element.classList.add("show");
}

// LOGIN

loginForm?.addEventListener("submit", async function (event) {
  event.preventDefault();

  clearErrors();

  const institutionalId = institutionalIdInput.value.trim();
  const password = passwordInput.value;
  if (!institutionalId) {
    showError(institutionalIdError, "Please enter your institutional ID.");
    return;
  }
  if (!password) {
    showError(passwordError, "Please enter your password.");
    return;
  }

  const loginButton = document.getElementById("loginButton");
  const originalButtonMarkup = loginButton.innerHTML;
  loginButton.disabled = true;
  loginButton.setAttribute("aria-busy", "true");
  loginButton.textContent = "Signing in...";

  clearAuthSession();

  let credentialsAccepted = false;
  try {
    const result = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ institutionalId, password }),
    });
    credentialsAccepted = true;

    if (!result?.token || !result.user) {
      throw new Error("The server returned an incomplete login response.");
    }

    localStorage.setItem("token", result.token);
    const profile = await apiRequest("/api/auth/me");
    if (!profile?.user?.id || !profile.user.role) {
      throw new Error("The server returned an incomplete profile.");
    }

    const user = { ...result.user, ...profile.user };
    if (!["student", "librarian", "admin"].includes(user.role)) {
      throw new Error("Your account has an unsupported role. Contact the administrator.");
    }

    localStorage.setItem("currentUser", JSON.stringify(user));
    localStorage.setItem("loggedInUser", JSON.stringify(user));

    loginMessage.textContent = "Login successful. Redirecting...";
    loginMessage.className = "login-message show success";
    window.location.replace(dashboardUrlForRole(user.role));
  } catch (error) {
    clearAuthSession();
    loginMessage.textContent =
      error.status === 401 && !credentialsAccepted
        ? "Invalid institutional ID or password."
        : error.message || "Unable to sign in. Please try again.";
    loginMessage.className = "login-message show error";
  } finally {
    loginButton.disabled = false;
    loginButton.removeAttribute("aria-busy");
    loginButton.innerHTML = originalButtonMarkup;
  }
});

const loginReason = new URLSearchParams(window.location.search).get("reason");
if (loginMessage && loginReason === "session") {
  loginMessage.textContent = "Your session expired. Please sign in again.";
  loginMessage.className = "login-message show error";
} else if (loginMessage && loginReason === "connection") {
  loginMessage.textContent =
    "Unable to verify your session. Sign in again when the server is available.";
  loginMessage.className = "login-message show error";
}

// FORGOT PASSWORD

forgotPassword?.addEventListener("click", function (event) {
  event.preventDefault();

  alert(
    "For password assistance, please contact the university library administrator.",
  );
});

// GET CURRENT USER

function getCurrentUser() {
  const user = localStorage.getItem("currentUser");

  if (user) {
    try {
      return JSON.parse(user);
    } catch {
      clearAuthSession();
    }
  }

  return null;
}

// CHECK IF USER IS LOGGED IN

function isLoggedIn() {
  return Boolean(localStorage.getItem("token") && getCurrentUser());
}

function clearAuthSession() {
  [
    "token",
    "currentUser",
    "loggedInUser",
    "libbrigadeCurrentUser",
    "user",
  ].forEach(function (key) {
    localStorage.removeItem(key);
  });
  sessionStorage.removeItem("libbrigade_librarian_session");
  sessionStorage.removeItem("librarianSession");
}

function dashboardUrlForRole(role) {
  const dashboards = {
    student: "/pages/student/home.html",
    librarian: "/pages/librarian.html",
    admin: "/pages/admin/dashboard.html",
  };
  return dashboards[role];
}

function redirectToLogin(reason) {
  const query = reason ? `?reason=${encodeURIComponent(reason)}` : "";
  window.location.replace(`/pages/auth/login.html${query}`);
}

async function requireAuthenticatedRole(requiredRole) {
  if (!localStorage.getItem("token")) {
    redirectToLogin("session");
    return false;
  }

  const response = await apiRequest("/api/auth/me");
  if (!response?.user?.id || !response.user.role) {
    clearAuthSession();
    redirectToLogin("session");
    return false;
  }

  const user = { ...(getCurrentUser() || {}), ...response.user };
  localStorage.setItem("currentUser", JSON.stringify(user));
  localStorage.setItem("loggedInUser", JSON.stringify(user));

  if (!["student", "librarian", "admin"].includes(user.role)) {
    clearAuthSession();
    redirectToLogin("session");
    return false;
  }

  if (requiredRole && user.role !== requiredRole) {
    window.location.replace(dashboardUrlForRole(user.role));
    return false;
  }

  return true;
}

// LOGOUT

function logoutUser() {
  clearAuthSession();
  redirectToLogin();
}

// PROTECT DASHBOARD

function requireLogin() {
  if (!isLoggedIn()) {
    redirectToLogin("session");
    return false;
  }

  return true;
}

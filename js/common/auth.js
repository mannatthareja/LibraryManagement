/* =========================================
   LIBBRIGADE AUTHENTICATION
========================================= */

/* =========================================
   GET FORM ELEMENTS
========================================= */

const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

const loginMessage = document.getElementById("loginMessage");

const emailError = document.getElementById("emailError");

const passwordError = document.getElementById("passwordError");

const forgotPassword = document.getElementById("forgotPassword");

/* =========================================
   SHOW / HIDE PASSWORD
========================================= */

togglePassword.addEventListener("click", function () {
  if (passwordInput.type === "password") {
    passwordInput.type = "text";

    togglePassword.textContent = "🙈";

    togglePassword.setAttribute("aria-label", "Hide password");
  } else {
    passwordInput.type = "password";

    togglePassword.textContent = "👁";

    togglePassword.setAttribute("aria-label", "Show password");
  }
});

/* =========================================
   CLEAR ERRORS
========================================= */

function clearErrors() {
  emailError.textContent = "";

  passwordError.textContent = "";

  emailError.classList.remove("show");

  passwordError.classList.remove("show");

  loginMessage.textContent = "";

  loginMessage.className = "login-message";
}

/* =========================================
   EMAIL VALIDATION
========================================= */

function validateEmail(email) {
  /*
        Official LibBrigade university
        email format.

        Example:

        aarav@libbrigade.edu
    */

  const emailPattern = /^[^\s@]+@libbrigade\.edu$/i;

  return emailPattern.test(email);
}

/* =========================================
   PASSWORD VALIDATION
========================================= */

function validatePassword(password) {
  return password.length > 0;
}

/* =========================================
   SHOW ERROR
========================================= */

function showError(element, message) {
  element.textContent = message;

  element.classList.add("show");
}

/* =========================================
   LOGIN
========================================= */

loginForm.addEventListener("submit", function (event) {
  /*
            Prevent page refresh.
        */

  event.preventDefault();

  clearErrors();

  const email = emailInput.value.trim();

  const password = passwordInput.value;

  let isValid = true;

  /* ---------- EMAIL CHECK ---------- */

  if (email === "") {
    showError(emailError, "Please enter your official email ID.");

    isValid = false;
  } else if (!validateEmail(email)) {
    showError(emailError, "Please use your official @libbrigade.edu email.");

    isValid = false;
  }

  /* ---------- PASSWORD CHECK ---------- */

  if (password === "") {
    showError(passwordError, "Please enter your password.");

    isValid = false;
  }

  /*
            Stop if form validation fails.
        */

  if (!isValid) {
    return;
  }

  /* =================================
           FIND USER
        ================================== */

  const user = users.find(function (user) {
    return user.email.toLowerCase() === email.toLowerCase();
  });

  /* =================================
           CHECK USER + PASSWORD
        ================================== */

  if (!user || user.password !== password) {
    loginMessage.textContent = "Invalid email or password.";

    loginMessage.classList.add("show", "error");

    return;
  }

  /* =================================
           CHECK ACCOUNT STATUS
        ================================== */

  if (user.status !== "active") {
    loginMessage.textContent =
      "Your account is currently inactive. Please contact the library administrator.";

    loginMessage.classList.add("show", "error");

    return;
  }

  /* =================================
           SAVE LOGGED-IN USER
        ================================== */

  localStorage.setItem("loggedInUser", JSON.stringify(user));

  setCurrentUser(user);

  /* =================================
           SUCCESS MESSAGE
        ================================== */

  loginMessage.textContent = "Login successful. Redirecting...";

  loginMessage.classList.add("show", "success");

  /* =================================
           ROLE-BASED REDIRECTION
        ================================= */

  setTimeout(function () {
    const dashboardPaths = {
      student: "../student/home.html",
      librarian: "../librarian/dashboard.html",
      admin: "../admin/dashboard.html",
    };

    const dashboardPath = dashboardPaths[user.role];

    if (!dashboardPath) {
      loginMessage.textContent =
        "Invalid user role. Please contact the administrator.";

      loginMessage.className = "login-message show error";

      return;
    }

    window.location.href = dashboardPath;
  }, 700);
});

/* =========================================
   FORGOT PASSWORD
========================================= */

forgotPassword.addEventListener("click", function (event) {
  event.preventDefault();

  alert(
    "For password assistance, please contact the university library administrator.",
  );
});

/* ============================================================
   LIBBRIGADE AUTHENTICATION
============================================================ */


/* ============================================================
   SESSION KEY
============================================================ */

const AUTH_USER_KEY =
  "currentUser";


/* ============================================================
   SAVE CURRENT USER
============================================================ */

function setCurrentUser(
  user
) {

  localStorage.setItem(
    AUTH_USER_KEY,
    JSON.stringify(user)
  );

}


/* ============================================================
   GET CURRENT USER
============================================================ */

function getCurrentUser() {

  const stored =
    localStorage.getItem(
      AUTH_USER_KEY
    );


  if (!stored) {

    return null;

  }


  try {

    return JSON.parse(
      stored
    );

  } catch {

    return null;

  }

}


/* ============================================================
   CHECK LOGIN
============================================================ */

function isLoggedIn() {

  return (
    getCurrentUser() !== null
  );

}


/* ============================================================
   LOGOUT
============================================================ */

function logoutUser() {

  localStorage.removeItem(
    AUTH_USER_KEY
  );


  localStorage.removeItem(
    "loggedInUser"
  );


  localStorage.removeItem(
    "libbrigadeCurrentUser"
  );


  localStorage.removeItem(
    "user"
  );


  window.location.href =
    "../auth/login.html";

}


/* ============================================================
   REQUIRE LOGIN
============================================================ */

function requireLogin() {

  if (!isLoggedIn()) {

    window.location.href =
      "../auth/login.html";

    return false;

  }


  return true;

}

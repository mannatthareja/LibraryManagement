const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginMessage = document.getElementById("loginMessage");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const forgotPassword = document.getElementById("forgotPassword");

// SHOW / HIDE PASSWORD

togglePassword.addEventListener("click", function () {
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
  emailError.textContent = "";
  passwordError.textContent = "";

  emailError.classList.remove("show");
  passwordError.classList.remove("show");

  loginMessage.textContent = "";
  loginMessage.className = "login-message";
}

// CHECK EMAIL

function validateEmail(email) {
  return /^[^\s@]+@libbrigade\.edu$/i.test(email);
}

// SHOW ERROR

function showError(element, message) {
  element.textContent = message;
  element.classList.add("show");
}

// LOGIN

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  let valid = true;

  if (email === "") {
    showError(emailError, "Please enter your official email ID.");
    valid = false;
  } else if (!validateEmail(email)) {
    showError(
      emailError,
      "Please use your official @libbrigade.edu email.",
    );
    valid = false;
  }

  if (password === "") {
    showError(passwordError, "Please enter your password.");
    valid = false;
  }

  if (!valid) {
    return;
  }

  // FIND USER

  const user = users.find(function (user) {
    return user.email.toLowerCase() === email.toLowerCase();
  });

  // CHECK EMAIL AND PASSWORD

  if (!user || user.password !== password) {
    loginMessage.textContent = "Invalid email or password.";
    loginMessage.className = "login-message show error";
    return;
  }

  // SAVE USER

  localStorage.setItem("currentUser", JSON.stringify(user));
  localStorage.setItem("loggedInUser", JSON.stringify(user));

  // SUCCESS MESSAGE

  loginMessage.textContent = "Login successful. Redirecting...";
  loginMessage.className = "login-message show success";

  // REDIRECT

  setTimeout(function () {
    if (user.role === "student") {
      window.location.href = "../student/home.html";
    } else if (user.role === "librarian") {
      window.location.href = "../librarian.html";
    } else if (user.role === "admin") {
      window.location.href = "../admin/dashboard.html";
    } else {
      loginMessage.textContent =
        "Invalid user role. Please contact the administrator.";

      loginMessage.className = "login-message show error";
    }
  }, 700);
});

// FORGOT PASSWORD

forgotPassword.addEventListener("click", function (event) {
  event.preventDefault();

  alert(
    "For password assistance, please contact the university library administrator.",
  );
});

// GET CURRENT USER

function getCurrentUser() {
  const user = localStorage.getItem("currentUser");

  if (user) {
    return JSON.parse(user);
  }

  return null;
}

// CHECK IF USER IS LOGGED IN

function isLoggedIn() {
  return getCurrentUser() !== null;
}

// LOGOUT

function logoutUser() {
  localStorage.removeItem("currentUser");
  localStorage.removeItem("loggedInUser");

  window.location.href = "../auth/login.html";
}

// PROTECT DASHBOARD

function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = "../auth/login.html";
    return false;
  }

  return true;
}
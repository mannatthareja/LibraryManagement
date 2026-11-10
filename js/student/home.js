// saving data in local storage and loading it !
function saveData(key, data) {
  localStorage.setItem("libbrigade_" + key, JSON.stringify(data));
}

function loadData(key, defaultValue) {
  const saved = localStorage.getItem("libbrigade_" + key);

  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (error) {
      console.log("Could not read:", key);
    }
  }

  return defaultValue;
}

// storing data here(hardcoded)
let studentBooks = [];
let studentTransactions = [];
let studentBookRequests = [];
let studentWishlist = loadData(
  "wishlist",
  typeof wishlist !== "undefined" ? wishlist : [],
);
let studentNotifications = loadData(
  "notifications",
  typeof notifications !== "undefined" ? notifications : [],
);
let studentActivities = loadData(
  "activity",
  typeof activities !== "undefined" ? activities : [],
);

saveData("wishlist", studentWishlist);
saveData("notifications", studentNotifications);
saveData("activity", studentActivities);
//getting book images here
function getBookImage(book) {
  if (!book || !book.title) {
    return "../../assets/images/books/cleancode.jpg";
  }

  const title = book.title.toLowerCase().trim();

  if (title.includes("hands-on machine learning")) {
    return "../../assets/images/books/hands-on-ml.jpg";
  }

  if (
    title.includes("artificial intelligence") &&
    title.includes("modern approach")
  ) {
    return "../../assets/images/books/ai-modern-approach.jpg";
  }

  if (title.includes("clean code")) {
    return "../../assets/images/books/cleancode.jpg";
  }

  if (title.includes("introduction to algorithms") || title.includes("clrs")) {
    return "../../assets/images/books/clrs.jpg";
  }

  if (title.includes("computer networks")) {
    return "../../assets/images/books/computer-networks.jpg";
  }

  if (title.includes("database") || title.includes("database system")) {
    return "../../assets/images/books/database.jpg";
  }

  if (title.includes("deep learning")) {
    return "../../assets/images/books/deep-learning.jpg";
  }

  if (
    title.includes("data structures") ||
    title.includes("dsa") ||
    title.includes("algorithm analysis")
  ) {
    return "../../assets/images/books/dsa.jpg";
  }

  if (title.includes("eloquent javascript")) {
    return "../../assets/images/books/eloquent-js.jpg";
  }

  if (title.includes("javascript") && title.includes("good parts")) {
    return "../../assets/images/books/javascript-good-parts.jpg";
  }

  if (
    title.includes("operating system") ||
    title.includes("operating system concepts")
  ) {
    return "../../assets/images/books/os.jpg";
  }

  if (title.includes("python crash course")) {
    return "../../assets/images/books/python-crash-course.jpg";
  }

  return "../../assets/images/books/cleancode.jpg";
}

function getLoggedInStudent() {
  return getCurrentUser();
}

let currentStudent = getLoggedInStudent();

function getStudentId() {
  if (currentStudent) {
    return (
      currentStudent.id || currentStudent.userId || currentStudent.studentId
    );
  }

  return null;
}

let studentId = getStudentId();

function getBook(bookId) {
  return studentBooks.find((book) => String(book.id) === String(bookId));
}

function formatDate(date) {
  if (!date) {
    return "-";
  }

  const d = new Date(date);

  if (isNaN(d.getTime())) {
    return "-";
  }

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getToday() {
  const date = new Date();

  return date.toISOString().split("T")[0];
}

function daysBetween(date1, date2) {
  const oneDay = 1000 * 60 * 60 * 24;

  const first = new Date(date1);
  const second = new Date(date2);

  first.setHours(0, 0, 0, 0);
  second.setHours(0, 0, 0, 0);

  return Math.ceil((second - first) / oneDay);
}


function getStudentTransactions() {
  return studentTransactions.filter(function (transaction) {
    return String(transaction.userId) === String(studentId);
  });
}

function getCurrentBooks() {
  return getStudentTransactions().filter(function (transaction) {
    return transaction.status === "issued" || transaction.status === "overdue";
  });
}

/* =========================================================
   7. UPDATE OVERDUE STATUS
   ========================================================= */

/* =========================================================
   8. LOAD STUDENT INFORMATION
   ========================================================= */

function loadStudentInformation() {
  if (!currentStudent) {
    return;
  }

  const name = currentStudent.name || "Student";

  const firstName = name.split(" ")[0];

  const studentFirstName = document.getElementById("studentFirstName");

  if (studentFirstName) {
    studentFirstName.textContent = firstName;
  }

  const botName = document.getElementById("botStudentName");

  if (botName) {
    botName.textContent = firstName;
  }

  const topName = document.getElementById("topStudentName");

  if (topName) {
    topName.textContent = name;
  }

  const sidebarName = document.getElementById("sidebarStudentName");

  if (sidebarName) {
    sidebarName.textContent = name;
  }

  const initials = firstName.charAt(0).toUpperCase();

  const topAvatar = document.getElementById("topProfileAvatar");

  if (topAvatar) {
    topAvatar.textContent = initials;
  }

  const sideAvatar = document.getElementById("sidebarProfileAvatar");

  if (sideAvatar) {
    sideAvatar.textContent = initials;
  }

  const profileAvatar = document.getElementById("profileAvatar");

  if (profileAvatar) {
    profileAvatar.textContent = initials;
  }

  const topInfo = document.getElementById("topStudentInfo");

  if (topInfo) {
    topInfo.textContent =
      (currentStudent.studentId || currentStudent.id || "") +
      " • " +
      (currentStudent.department || "") +
      " • Sem " +
      (currentStudent.semester || "");
  }

  const profileName = document.getElementById("profileName");

  if (profileName) {
    profileName.textContent = name;
  }

  const profileId = document.getElementById("profileStudentId");

  if (profileId) {
    profileId.textContent =
      currentStudent.studentId || currentStudent.id || "-";
  }

  const profileEmail = document.getElementById("profileEmail");

  if (profileEmail) {
    profileEmail.textContent = currentStudent.email || "-";
  }

  const profileDepartment = document.getElementById("profileDepartment");

  if (profileDepartment) {
    profileDepartment.textContent = currentStudent.department || "-";
  }

  const profileSemester = document.getElementById("profileSemester");

  if (profileSemester) {
    profileSemester.textContent = currentStudent.semester
      ? "Semester " + currentStudent.semester
      : "-";
  }

  const profilePhone = document.getElementById("profilePhone");

  if (profilePhone) {
    profilePhone.textContent = currentStudent.phone || "-";
  }

  const profileJoined = document.getElementById("profileJoined");

  if (profileJoined) {
    profileJoined.textContent = formatDate(
      currentStudent.joinedDate || currentStudent.memberSince,
    );
  }
}

/* =========================================================
   9. DASHBOARD STATISTICS
   ========================================================= */

function loadDashboardStats() {
  const current = getCurrentBooks();

  const issued = current.filter(function (transaction) {
    return transaction.status === "issued";
  }).length;

  const overdue = current.filter(function (transaction) {
    return transaction.status === "overdue";
  }).length;

  const dueSoon = current.filter(function (transaction) {
    if (transaction.status !== "issued") {
      return false;
    }

    const days = daysBetween(getToday(), transaction.dueDate);

    return days >= 0 && days <= 3;
  }).length;

  const totalFine = current.reduce(function (total, transaction) {
    return total + Number(transaction.fine || 0);
  }, 0);

  setText("issuedCount", issued + overdue);

  setText("dueSoonCount", dueSoon);

  setText("overdueCount", overdue);

  setText("fineAmount", "₹" + totalFine);

  setText("myIssuedSummary", issued + overdue);

  setText("myDueSummary", dueSoon);

  setText("myOverdueSummary", overdue);

  setText("myFineSummary", "₹" + totalFine);
}

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}

/* =========================================================
   10. CURRENT BOOKS ON DASHBOARD
   ========================================================= */

function renderDashboardBooks() {
  const container = document.getElementById("dashboardCurrentBooks");

  if (!container) {
    return;
  }

  const current = getCurrentBooks();

  if (current.length === 0) {
    container.innerHTML = `
            <div class="empty-state">
                <strong>No books currently issued</strong>
                <p>Browse the library catalog to find a book.</p>
            </div>
        `;

    return;
  }

  container.innerHTML = current
    .slice(0, 3)
    .map(function (transaction) {
      const book = getBook(transaction.bookId);

      if (!book) {
        return "";
      }

      const overdue = transaction.status === "overdue";

      return `
                <div class="current-book">

                    <img
    src="${getBookImage(book)}"
    class="book-small-cover"
    alt="${escapeApiHtml(book.title)}"
>

                    <div class="current-book-info">

                        <strong>
                            ${escapeApiHtml(book.title)}
                        </strong>

                        <small>
                            ${escapeApiHtml(book.author || "")}
                        </small>

                        <div class="due-date">

                            ${
                              overdue
                                ? "⚠ Overdue • Fine ₹" + (transaction.fine || 0)
                                : "Due " + formatDate(transaction.dueDate)
                            }

                        </div>

                    </div>

                </div>
            `;
    })
    .join("");
}

/* =========================================================
   11. BOOK CARD
   ========================================================= */

function createBookCard(book) {
  const saved = isBookInWishlist(book.id);

  const available = Number(book.availableCopies || 0) > 0;

  return `
        <div class="book-card">

            <img
    src="${getBookImage(book)}"
    alt="${escapeApiHtml(book.title)}"
    class="book-cover"
>

            <div class="book-card-body">

                <h3>
                    ${escapeApiHtml(book.title)}
                </h3>

                <div class="author">
                    ${escapeApiHtml(book.author || "Unknown Author")}
                </div>

                <div class="rating">
                    ★ ${book.rating || "N/A"}
                </div>

                <span class="availability ${
                  available ? "available" : "unavailable"
                }">

                    ${
                      available
                        ? book.availableCopies + " Available"
                        : "Currently Unavailable"
                    }

                </span>

                <div class="book-actions">

                    <button
                        type="button"
                        onclick="showBookDetails('${book.id}')"
                    >
                        Details
                    </button>

                    <button
                        type="button"
                        class="primary"
                        onclick="toggleWishlist('${book.id}')"
                    >
                        ${saved ? "♥ Saved" : "♡ Save"}
                    </button>

                    <button
                        type="button"
                        class="primary"
                        ${available ? "" : "disabled"}
                        onclick="requestStudentBook('${book.id}', this)"
                    >
                        Request Book
                    </button>

                </div>

                <p data-book-api-status role="status" aria-live="polite" hidden></p>

            </div>

        </div>
    `;
}

async function requestStudentBook(bookId, button) {
  if (!isMongoObjectId(bookId) || !button || button.disabled) {
    return;
  }

  const status = button.closest(".book-card")?.querySelector("[data-book-api-status]");
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Requesting…";
  button.setAttribute("aria-busy", "true");

  try {
    await createApiBookRequest(bookId);
    if (status) {
      status.hidden = false;
      setApiStatus(status, "Book request submitted.", "success");
    }
    await Promise.all([loadStudentBooks(), loadStudentBookRequests()]);
  } catch (error) {
    if (status) {
      status.hidden = false;
      setApiStatus(status, escapeApiMessage(error.message), "error");
    }
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
    button.removeAttribute("aria-busy");
  }
}

function renderStudentBookRequests() {
  const container = document.getElementById("myBookRequests");
  if (!container) return;

  if (studentBookRequests.length === 0) {
    container.innerHTML = '<div class="empty-state"><strong>No book requests yet</strong><p>Requests you submit will appear here.</p></div>';
    return;
  }

  const table = document.createElement("table");
  table.className = "books-table";
  const head = table.createTHead();
  const headingRow = head.insertRow();
  ["Book", "Requested", "Status"].forEach((label) => {
    const cell = document.createElement("th");
    cell.textContent = label;
    headingRow.appendChild(cell);
  });
  const body = table.createTBody();

  studentBookRequests.forEach((request) => {
    const row = body.insertRow();
    const bookCell = row.insertCell();
    bookCell.textContent = request.book?.title || "Book unavailable";
    const dateCell = row.insertCell();
    dateCell.textContent = formatDate(request.requestDate);
    const statusCell = row.insertCell();
    const badge = document.createElement("span");
    badge.className = `status-pill status-${request.status}`;
    badge.textContent =
      request.status.charAt(0).toUpperCase() + request.status.slice(1);
    statusCell.appendChild(badge);
  });

  container.replaceChildren(table);
}

/* =========================================================
   12. RECOMMENDED BOOKS
   ========================================================= */

function renderRecommendedBooks() {
  const container = document.getElementById("recommendedBooks");

  if (!container) {
    return;
  }

  const recommended = studentBooks
    .slice()
    .sort(function (a, b) {
      return Number(b.popularity || 0) - Number(a.popularity || 0);
    })
    .slice(0, 4);

  container.innerHTML = recommended.map(createBookCard).join("");
}

/* =========================================================
   13. CATEGORIES
   ========================================================= */

function loadCategories() {
  const select = document.getElementById("categoryFilter");

  if (!select) {
    return;
  }

  select.innerHTML = '<option value="">All Categories</option>';

  const selected = select.value;
  const categoryNames = [...new Set(
    studentBooks.map(book => book.category).filter(Boolean),
  )].sort((a, b) => a.localeCompare(b));
  categoryNames.forEach(function (category) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.appendChild(option);
  });
  if (categoryNames.includes(selected)) select.value = selected;
}

/* =========================================================
   14. BROWSE BOOKS
   ========================================================= */

function renderBrowseBooks() {
  const grid = document.getElementById("browseBooksGrid");

  if (!grid) {
    return;
  }

  const searchInput = document.getElementById("bookSearch");

  const categorySelect = document.getElementById("categoryFilter");

  const availabilitySelect = document.getElementById("availabilityFilter");

  const sortSelect = document.getElementById("sortBooks");

  const search = searchInput ? searchInput.value.toLowerCase().trim() : "";

  const category = categorySelect ? categorySelect.value : "";

  const availability = availabilitySelect ? availabilitySelect.value : "";

  const sort = sortSelect ? sortSelect.value : "popular";

  let result = studentBooks.filter(function (book) {
    const title = String(book.title || "").toLowerCase();

    const author = String(book.author || "").toLowerCase();

    const isbn = String(book.isbn || "").toLowerCase();

    const bookCategory = String(book.category || "").toLowerCase();

    const searchMatch =
      !search ||
      title.includes(search) ||
      author.includes(search) ||
      isbn.includes(search) ||
      bookCategory.includes(search);

    const categoryMatch = !category || book.category === category;

    let availabilityMatch = true;

    if (availability === "available") {
      availabilityMatch = Number(book.availableCopies || 0) > 0;
    }

    if (availability === "unavailable") {
      availabilityMatch = Number(book.availableCopies || 0) === 0;
    }

    return searchMatch && categoryMatch && availabilityMatch;
  });

  if (sort === "title") {
    result.sort(function (a, b) {
      return String(a.title).localeCompare(String(b.title));
    });
  }

  if (sort === "rating") {
    result.sort(function (a, b) {
      return Number(b.rating || 0) - Number(a.rating || 0);
    });
  }

  if (sort === "popular") {
    result.sort(function (a, b) {
      return Number(b.popularity || 0) - Number(a.popularity || 0);
    });
  }

  if (sort === "availability") {
    result.sort(function (a, b) {
      return Number(b.availableCopies || 0) - Number(a.availableCopies || 0);
    });
  }

  setText("bookResultCount", result.length + " books");

  if (result.length === 0) {
    grid.innerHTML = `
            <div class="empty-state">
                <strong>No books found</strong>
                <p>Try another search or filter.</p>
            </div>
        `;

    return;
  }

  grid.innerHTML = result.map(createBookCard).join("");
}

/* =========================================================
   15. WISHLIST
   ========================================================= */

function getWishlistRecord() {
  let record = studentWishlist.find(function (item) {
    return item.userId === studentId || item.studentId === studentId;
  });

  if (!record) {
    record = {
      userId: studentId,
      bookIds: [],
    };

    studentWishlist.push(record);

    saveData("wishlist", studentWishlist);
  }

  return record;
}

function getWishlistBookIds() {
  const record = getWishlistRecord();

  return record.bookIds || [];
}

function isBookInWishlist(bookId) {
  return getWishlistBookIds().includes(bookId);
}

function toggleWishlist(bookId) {
  const record = getWishlistRecord();

  if (!record.bookIds) {
    record.bookIds = [];
  }

  const index = record.bookIds.indexOf(bookId);

  if (index === -1) {
    record.bookIds.push(bookId);
  } else {
    record.bookIds.splice(index, 1);
  }

  saveData("wishlist", studentWishlist);

  renderWishlist();
  renderBrowseBooks();
  renderRecommendedBooks();
}

function renderWishlist() {
  const container = document.getElementById("wishlistGrid");

  if (!container) {
    return;
  }

  const ids = getWishlistBookIds();

  const savedBooks = studentBooks.filter(function (book) {
    return ids.includes(book.id);
  });

  if (savedBooks.length === 0) {
    container.innerHTML = `
            <div class="empty-state">
                <strong>Your wishlist is empty</strong>
                <p>
                    Save books from Browse Books.
                </p>
            </div>
        `;

    return;
  }

  container.innerHTML = savedBooks.map(createBookCard).join("");
}

/* =========================================================
   16. BOOK DETAILS MODAL
   ========================================================= */

async function showBookDetails(bookId) {
  const modal = document.getElementById("bookDetailsModal");
  const content = document.getElementById("bookDetailsContent");
  const title = document.getElementById("bookDetailsTitle");
  title.textContent = "Book details";
  content.innerHTML = '<div class="empty-state">Loading book details…</div>';
  modal.hidden = false;
  document.body.classList.add("modal-open");

  let book;
  try {
    book = await getApiBook(bookId);
    if (book) {
      studentBooks = studentBooks.map((item) =>
        String(item.id) === String(book.id) ? book : item,
      );
    }
  } catch (error) {
    content.innerHTML = `<div class="empty-state"><strong>Could not load book details</strong><p>${escapeApiMessage(error.message)}</p></div>`;
    return;
  }

  if (!book) {
    content.innerHTML = '<div class="empty-state">Book not found.</div>';
    return;
  }

  title.textContent = book.title;

  const available = Number(book.availableCopies || 0) > 0;

  content.innerHTML = `

        <div class="book-details-summary">

            <img
    src="${getBookImage(book)}"
    alt="${escapeApiHtml(book.title)}"
    class="book-details-cover"
>

            <div>

                <p class="book-details-author">
                    ${escapeApiHtml(book.author || "Unknown Author")}
                </p>

                <span class="availability ${
                  available ? "available" : "unavailable"
                }">

                    ${
                      available
                        ? book.availableCopies + " copies available"
                        : "Currently unavailable"
                    }

                </span>

                <p class="book-details-description">
                    ${escapeApiHtml(book.description || "No description available.")}
                </p>

            </div>

        </div>


        <dl class="book-details-meta">

            <div>
                <dt>Category</dt>
                <dd>
                    ${escapeApiHtml(book.category || "-")}
                </dd>
            </div>

            <div>
                <dt>Publisher</dt>
                <dd>
                    ${escapeApiHtml(book.publisher || "-")}
                </dd>
            </div>

            <div>
                <dt>Published</dt>
                <dd>
                    ${escapeApiHtml(book.year || "-")}
                </dd>
            </div>

            <div>
                <dt>ISBN</dt>
                <dd>
                    ${escapeApiHtml(book.isbn || "-")}
                </dd>
            </div>

            <div>
                <dt>Library Location</dt>
                <dd>
                    ${escapeApiHtml(book.rack || "-")},
                    ${escapeApiHtml(book.shelf || "-")}
                    ${book.floor ? ", Floor " + escapeApiHtml(book.floor) : ""}
                </dd>
            </div>

            <div>
                <dt>Availability</dt>
                <dd>
                    ${
                      available
                        ? book.availableCopies + " copies available"
                        : "Currently unavailable"
                    }
                </dd>
            </div>

        </dl>

    `;

}

function closeBookDetails() {
  const modal = document.getElementById("bookDetailsModal");

  if (modal) {
    modal.hidden = true;
  }

  document.body.classList.remove("modal-open");
}

/* =========================================================
   17. MY BOOKS
   ========================================================= */

function renderMyBooks() {
  const container = document.getElementById("myBooksTable");

  if (!container) {
    return;
  }

  const current = getCurrentBooks();

  if (current.length === 0) {
    container.innerHTML = `
            <div class="empty-state">
                <strong>
                    No currently issued books
                </strong>

                <p>
                    You don't have any books issued right now.
                </p>
            </div>
        `;

    return;
  }

  let html = `

        <table class="books-table">

            <thead>

                <tr>

                    <th>Book</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Fine</th>
                    <th>Action</th>

                </tr>

            </thead>

            <tbody>

    `;

  current.forEach(function (transaction) {
    const book = getBook(transaction.bookId);

    const overdue = transaction.status === "overdue";

    html += `

            <tr>

                <td>

                    <strong>
                        ${book ? book.title : "Unknown Book"}
                    </strong>

                    <br>

                    <small>
                        ${book ? book.author : ""}
                    </small>

                </td>


                <td>
                    ${formatDate(transaction.issueDate)}
                </td>


                <td>
                    ${formatDate(transaction.dueDate)}
                </td>


                <td>

                    <span class="status-pill ${
                      overdue ? "status-overdue" : "status-issued"
                    }">

                        ${overdue ? "Overdue" : "Issued"}

                    </span>

                </td>


                <td>
                    ₹${transaction.fine || 0}
                </td>


                <td>

                    ${
                      book
                        ? `
                            <button
                                class="action-btn"
                                onclick="showBookDetails('${book.id}')"
                            >
                                Details
                            </button>
                        `
                        : ""
                    }

                </td>

            </tr>

        `;
  });

  html += `

            </tbody>

        </table>

    `;

  container.innerHTML = html;
}

/* =========================================================
   18. AVAILABILITY ALERTS
   ========================================================= */

function renderAvailabilityAlerts() {
  const container = document.getElementById("availabilityAlerts");

  if (!container) {
    return;
  }

  const unavailable = studentBooks.filter(function (book) {
    return Number(book.availableCopies || 0) === 0;
  });

  if (unavailable.length === 0) {
    container.innerHTML = `
            <div class="empty-state">
                <strong>
                    All books are currently available
                </strong>

                <p>
                    There are no availability alerts.
                </p>
            </div>
        `;

    return;
  }

  container.innerHTML = unavailable
    .map(function (book) {
      return `

                <div class="alert-item">

                    <div class="alert-icon">
                        🔔
                    </div>

                    <div class="alert-info">

                        <strong>
                            ${escapeApiHtml(book.title)}
                        </strong>

                        <p>
                            ${escapeApiHtml(book.author || "")}
                            • Rating ★
                            ${book.rating || "N/A"}
                        </p>

                    </div>

                    <div class="alert-status">

                        Currently unavailable

                    </div>

                </div>

            `;
    })
    .join("");
}

/* =========================================================
   19. BORROWING HISTORY
   ========================================================= */

function renderHistory() {
  const container = document.getElementById("historyList");

  if (!container) {
    return;
  }

  const history = getStudentTransactions();

  if (history.length === 0) {
    container.innerHTML = `
            <div class="empty-state">

                <strong>
                    No borrowing activity yet
                </strong>

                <p>
                    Your borrowing and return history will appear here.
                </p>

            </div>
        `;

    return;
  }

  container.innerHTML = history
    .map(function (activity) {
      const book = activity.book || getBook(activity.bookId);

      return `

                <div class="history-item">

                    <div class="history-icon">
                        📚
                    </div>

                    <div class="history-info">

                        <strong>
                            ${
                              activity.status === "returned"
                                ? "Returned"
                                : activity.status === "overdue"
                                  ? "Overdue"
                                  : "Issued"
                            }
                        </strong>

                        <small>${book ? book.title : "Book"} · Due ${formatDate(activity.dueDate)} · Returned ${formatDate(activity.returnDate)} · Fine ₹${Number(activity.fine) || 0}</small>

                    </div>

                    <div class="history-date">

                        ${formatDate(activity.issueDate)}

                    </div>

                </div>

            `;
    })
    .join("");
}

/* =========================================================
   20. NOTIFICATIONS
   ========================================================= */

function getStudentNotifications() {
  return studentNotifications.filter(function (notification) {
    return (
      notification.userId === studentId || notification.studentId === studentId
    );
  });
}

function updateNotificationCount() {
  const unread = getStudentNotifications().filter(function (notification) {
    return !notification.read;
  });

  setText("notificationCount", unread.length);
}

function openNotifications() {
  const modal = document.getElementById("notificationsModal");

  const content = document.getElementById("notificationsContent");

  const userNotifications = getStudentNotifications()
    .slice()
    .sort(function (a, b) {
      return new Date(b.date || b.timestamp) - new Date(a.date || a.timestamp);
    });

  if (userNotifications.length === 0) {
    content.innerHTML = `

            <div class="notifications-empty">

                <strong>
                    No notifications yet
                </strong>

                <p>
                    Updates about your library
                    account will appear here.
                </p>

            </div>

        `;
  } else {
    content.innerHTML = userNotifications
      .map(function (notification) {
        return `

                        <article class="
                            notification-card
                            ${notification.read ? "" : "unread"}
                        ">

                            <div
                                class="
                                notification-card-dot
                                "
                            ></div>

                            <div>

                                <h3>
                                    ${notification.title || "Library Update"}
                                </h3>

                                <p>
                                    ${notification.message || ""}
                                </p>

                                <time>
                                    ${formatDate(
                                      notification.date ||
                                        notification.timestamp,
                                    )}
                                </time>

                            </div>

                        </article>

                    `;
      })
      .join("");
  }

  /*
       Mark this student's notifications as read.
    */

  studentNotifications.forEach(function (notification) {
    if (
      notification.userId === studentId ||
      notification.studentId === studentId
    ) {
      notification.read = true;
    }
  });

  saveData("notifications", studentNotifications);

  updateNotificationCount();

  modal.hidden = false;

  document.body.classList.add("modal-open");
}

function closeNotifications() {
  const modal = document.getElementById("notificationsModal");

  if (modal) {
    modal.hidden = true;
  }

  document.body.classList.remove("modal-open");
}

/* =========================================================
   21. LIBRARY TIMINGS
   ========================================================= */

function getLibraryOpenStatus() {
  const now = new Date();

  const day = now.getDay();

  const hour = now.getHours();

  /*
       Sunday = closed
       Monday-Saturday = 8 AM - 8 PM
    */

  return day !== 0 && hour >= 8 && hour < 20;
}

function updateLibraryStatus() {
  /*
       Your current HTML has the text directly
       inside .library-status, so we find it safely.
    */

  const statusBox = document.querySelector(".library-status");

  if (!statusBox) {
    return;
  }

  const strong = statusBox.querySelector("strong");

  const small = statusBox.querySelector("small");

  const open = getLibraryOpenStatus();

  if (strong) {
    strong.textContent = open ? "Library is Open" : "Library is Closed";
  }

  if (small) {
    small.textContent = open ? "Closes at 8:00 PM" : "Opens at 8:00 AM";
  }
}

/* =========================================================
   22. CHATBOT
   ========================================================= */

function addChatMessage(message, type) {
  const container = document.getElementById("chatMessages");

  if (!container) {
    return;
  }

  const div = document.createElement("div");

  div.className = type === "user" ? "user-message" : "bot-message";

  div.innerHTML = message;

  container.appendChild(div);

  container.scrollTop = container.scrollHeight;
}

function getBotResponse(question) {
  const q = question.toLowerCase().trim();

  /*
       SEARCH BOOK
    */

  if (q.includes("find") || q.includes("search")) {
    return `
            You can search books from
            <strong>Browse Books</strong>.

            <br><br>

            Search using the book title,
            author, ISBN or category.
        `;
  }

  /*
       DUE BOOKS
    */

  if (q.includes("due") || q.includes("borrowed") || q.includes("issued")) {
    const current = getCurrentBooks();

    if (current.length === 0) {
      return `
                You currently have
                <strong>no issued books</strong>.
            `;
    }

    return current
      .map(function (transaction) {
        const book = getBook(transaction.bookId);

        if (!book) {
          return "";
        }

        if (transaction.status === "overdue") {
          return `
                        <strong>
                            ${escapeApiHtml(book.title)}
                        </strong>

                        — Overdue

                        <br>
                        Fine:
                        ₹${transaction.fine || 0}
                    `;
        }

        return `
                    <strong>
                        ${escapeApiHtml(book.title)}
                    </strong>

                    — Due
                    ${formatDate(transaction.dueDate)}
                `;
      })
      .join("<br><br>");
  }

  /*
       LIBRARY TIMINGS
    */

  if (
    q.includes("timing") ||
    q.includes("hours") ||
    q.includes("open") ||
    q.includes("close")
  ) {
    const open = getLibraryOpenStatus();

    return `

            The library is currently

            <strong>
                ${open ? "OPEN" : "CLOSED"}
            </strong>.

            <br><br>

            Monday to Saturday:
            <strong>
                8:00 AM - 8:00 PM
            </strong>

            <br>

            Sunday:
            <strong>
                Closed
            </strong>.

        `;
  }

  /*
       BORROWING
    */

  if (q.includes("borrow") || q.includes("issue")) {
    return `

            To borrow a book:

            <br><br>

            1. Find the book in
            <strong>Browse Books</strong>.

            <br>

            2. Check its availability.

            <br>

            3. Find its rack and shelf.

            <br>

            4. Ask the librarian
            to issue the book.

        `;
  }

  /*
       WISHLIST
    */

  if (q.includes("wishlist") || q.includes("save")) {
    return `

            You can save books to your
            <strong>Wishlist</strong>
            from Browse Books.

            <br><br>

            Your wishlist is saved in
            LocalStorage, so it remains
            after refreshing the page.

        `;
  }

  /*
       FINE
    */

  if (q.includes("fine") || q.includes("penalty")) {
    const fine = getCurrentBooks().reduce(function (total, transaction) {
      return total + Number(transaction.fine || 0);
    }, 0);

    return `

            Your current total fine is

            <strong>
                ₹${fine}
            </strong>.

            <br><br>

            You can see the complete
            details in <strong>My Books</strong>.

        `;
  }

  /*
       PROFILE
    */

  if (
    q.includes("profile") ||
    q.includes("account") ||
    q.includes("student id")
  ) { 
    return `

            You can see your student ID,
            email, department, semester
            and phone number in the
            <strong>Profile</strong>
            section.

        `;
  }

  return `

        I can help you with:

        <br><br>

        • Finding books
        <br>
        • Book availability
        <br>
        • Your issued books
        <br>
        • Due dates
        <br>
        • Fine information
        <br>
        • Wishlist
        <br>
        • Library timings

    `;
}

/* =========================================================
   23. CHAT INPUT
   ========================================================= */

function sendChatMessage() {
  const input = document.getElementById("chatInput");

  if (!input) {
    return;
  }

  const question = input.value.trim();

  if (!question) {
    return;
  }

  addChatMessage(question, "user");

  input.value = "";

  const response = getBotResponse(question);

  setTimeout(function () {
    addChatMessage(response, "bot");
  }, 300);
}

/* =========================================================
   24. NAVIGATION
   ========================================================= */

function goToSection(sectionId) {
  const section = document.getElementById(sectionId);

  if (!section) {
    return;
  }

  section.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });

  /*
       Update active sidebar link.
    */

  document.querySelectorAll(".nav-link").forEach(function (link) {
    link.classList.remove("active");

    if (link.getAttribute("href") === "#" + sectionId) {
      link.classList.add("active");
    }
  });
}

/* =========================================================
   25. SIDEBAR NAVIGATION
   ========================================================= */

function setupNavigation() {
  document.querySelectorAll(".nav-link").forEach(function (link) {
    link.addEventListener("click", function (event) {
      const href = link.getAttribute("href");

      if (href && href.startsWith("#")) {
        event.preventDefault();

        const target = href.substring(1);

        goToSection(target);
      }
    });
  });

  /*
       Buttons having data-target
       automatically navigate.
    */

  document.querySelectorAll("[data-target]").forEach(function (button) {
    button.addEventListener("click", function () {
      const target = button.dataset.target;

      if (target) {
        goToSection(target);
      }
    });
  });
}

/* =========================================================
   26. TOP SEARCH
   ========================================================= */

function performGlobalSearch() {
  const globalSearch = document.getElementById("globalSearch");

  const bookSearch = document.getElementById("bookSearch");

  if (!globalSearch) {
    return;
  }

  const value = globalSearch.value.trim();

  if (bookSearch) {
    bookSearch.value = value;
  }

  goToSection("browse");

  loadStudentBooks();
}

function setupGlobalSearch() {
  const button = document.getElementById("globalSearchButton");

  const input = document.getElementById("globalSearch");

  if (button) {
    button.addEventListener("click", performGlobalSearch);
  }

  if (input) {
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        performGlobalSearch();
      }
    });
  }
}

/* =========================================================
   27. BOOK SEARCH FILTERS
   ========================================================= */

function setupBookFilters() {
  const search = document.getElementById("bookSearch");

  const category = document.getElementById("categoryFilter");

  const availability = document.getElementById("availabilityFilter");

  const sort = document.getElementById("sortBooks");

  if (search) {
    search.addEventListener("input", scheduleStudentBookSearch);
  }

  if (category) {
    category.addEventListener("change", loadStudentBooks);
  }

  if (availability) {
    availability.addEventListener("change", renderBrowseBooks);
  }

  if (sort) {
    sort.addEventListener("change", loadStudentBooks);
  }
}

let studentBookSearchTimer;
let studentBookRequestId = 0;

function scheduleStudentBookSearch() {
  clearTimeout(studentBookSearchTimer);
  studentBookSearchTimer = setTimeout(loadStudentBooks, 250);
}

async function loadStudentBooks() {
  const requestId = ++studentBookRequestId;
  const grid = document.getElementById("browseBooksGrid");
  setApiLoading(grid, true);
  if (grid) grid.innerHTML = '<div class="empty-state">Loading books…</div>';
  try {
    const sort = document.getElementById("sortBooks")?.value || "popular";
    const sortBy = sort === "title" ? "title" :
      sort === "rating" ? "rating" :
        sort === "availability" ? "createdAt" : "popularity";
    const result = await listApiBooks({
      search: document.getElementById("bookSearch")?.value.trim(),
      category: document.getElementById("categoryFilter")?.value,
      sortBy,
      order: sort === "title" ? "asc" : "desc",
    });
    if (requestId !== studentBookRequestId) return;
    studentBooks = result.items;
    loadCategories();
    renderBrowseBooks();
    renderRecommendedBooks();
    renderAvailabilityAlerts();
    renderWishlist();
  } catch (error) {
    if (requestId !== studentBookRequestId) return;
    if (grid) grid.innerHTML = `<div class="empty-state"><strong>Could not load books</strong><p>${escapeApiMessage(error.message)}</p></div>`;
  } finally {
    if (requestId === studentBookRequestId) setApiLoading(grid, false);
  }
}

async function loadStudentTransactions() {
  const container = document.getElementById("historyList");
  const table = document.getElementById("myBooksTable");
  if (table) table.innerHTML = '<div class="empty-state">Loading your loans…</div>';
  if (container) container.innerHTML = '<div class="empty-state">Loading transaction history…</div>';
  try {
    studentTransactions = await listApiTransactions({ userId: studentId });
    loadDashboardStats();
    renderDashboardBooks();
    renderMyBooks();
    renderHistory();
  } catch (error) {
    const state = `<div class="empty-state"><strong>Could not load transactions</strong><p>${escapeApiMessage(error.message)}</p></div>`;
    if (table) table.innerHTML = state;
    if (container) container.innerHTML = state;
  }
}

async function loadStudentBookRequests() {
  const container = document.getElementById("myBookRequests");
  if (container) container.innerHTML = '<div class="empty-state">Loading your book requests…</div>';
  try {
    studentBookRequests = await listApiBookRequests();
    renderStudentBookRequests();
  } catch (error) {
    studentBookRequests = [];
    if (container) {
      container.innerHTML = `<div class="empty-state"><strong>Could not load book requests</strong><p>${escapeApiMessage(error.message)}</p></div>`;
    }
  }
}

function escapeApiMessage(message) {
  return escapeApiHtml(message || "Please try again.");
}

/* =========================================================
   28. CHATBOT SETUP
   ========================================================= */

function setupChatbot() {
  const send = document.getElementById("sendChat");

  const input = document.getElementById("chatInput");

  if (send) {
    send.addEventListener("click", sendChatMessage);
  }

  if (input) {
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        sendChatMessage();
      }
    });
  }

  document
    .querySelectorAll(".chat-suggestions button")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        const question = button.dataset.question;

        if (input) {
          input.value = question;

          sendChatMessage();
        }
      });
    });
}

/* =========================================================
   29. MODAL SETUP
   ========================================================= */

function setupModals() {
  const closeBook = document.getElementById("closeBookDetails");

  const closeNotificationsButton =
    document.getElementById("closeNotifications");

  const notificationButton = document.getElementById("notificationBtn");

  if (closeBook) {
    closeBook.addEventListener("click", closeBookDetails);
  }

  if (closeNotificationsButton) {
    closeNotificationsButton.addEventListener("click", closeNotifications);
  }

  if (notificationButton) {
    notificationButton.addEventListener("click", openNotifications);
  }

  /*
       Clicking outside the modal closes it.
    */

  document.querySelectorAll(".book-details-modal").forEach(function (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        modal.hidden = true;

        document.body.classList.remove("modal-open");
      }
    });
  });

  /*
       ESC closes modal.
    */

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeBookDetails();
      closeNotifications();
    }
  });
}

/* =========================================================
   30. LOGOUT
   ========================================================= */

function setupLogout() {
  const button = document.getElementById("logoutBtn");

  if (!button) {
    return;
  }

  button.addEventListener("click", function () {
    const confirmLogout = confirm("Are you sure you want to logout?");

    if (!confirmLogout) {
      return;
    }

    logoutUser();
  });
}

/* =========================================================
   31. ACTIVE SIDEBAR WHILE SCROLLING
   ========================================================= */

function setupScrollSpy() {
  const sections = document.querySelectorAll(".page-section");

  const links = document.querySelectorAll(".sidebar-nav .nav-link");

  window.addEventListener("scroll", function () {
    let current = "dashboard";

    sections.forEach(function (section) {
      const top = section.getBoundingClientRect().top;

      if (top <= 180) {
        current = section.id;
      }
    });

    links.forEach(function (link) {
      link.classList.remove("active");

      if (link.getAttribute("href") === "#" + current) {
        link.classList.add("active");
      }
    });
  });
}

/* =========================================================
   32. REFRESH DATA IF LOCAL STORAGE CHANGES
   ========================================================= */

window.addEventListener("storage", function (event) {
  if (event.key === "libbrigade_notifications") {
    studentNotifications = loadData("notifications", studentNotifications);

    updateNotificationCount();
  }

  if (event.key === "libbrigade_wishlist") {
    studentWishlist = loadData("wishlist", studentWishlist);

    renderWishlist();
    renderBrowseBooks();
    renderRecommendedBooks();
  }
});

/* =========================================================
   33. INITIALIZE EVERYTHING
   ========================================================= */

async function initializeStudentDashboard() {
  try {
    if (!(await requireAuthenticatedRole("student"))) {
      return;
    }
  } catch (error) {
    if (error.status !== 401) {
      redirectToLogin("connection");
    }
    return;
  }

  currentStudent = getCurrentUser();
  studentId = currentStudent.id;
  document.body.classList.remove("auth-pending");
  console.log("LibBrigade Student Dashboard loaded.");

  loadStudentInformation();
  loadDashboardStats();
  loadCategories();
  renderWishlist();
  updateNotificationCount();

  updateLibraryStatus();

  setupNavigation();

  setupGlobalSearch();

  setupBookFilters();

  setupChatbot();

  setupModals();

  setupLogout();

  setupScrollSpy();
  await Promise.all([
    loadStudentBooks(),
    loadStudentTransactions(),
    loadStudentBookRequests(),
  ]);
}

/* =========================================================
   34. START
   ========================================================= */

document.addEventListener("DOMContentLoaded", initializeStudentDashboard);

// ============================================================
// LIBBRIGADE - LIBRARIAN DASHBOARD
// ============================================================

// ============================================================
// 2. DATA
// ============================================================

let libraryBooks = [];
let libraryTransactions = [];
let libraryBookRequests = [];
let librarianUser = null;

// ============================================================
// 4. SESSION
// ============================================================

function createSession() {
  if (!sessionStorage.getItem("libbrigade_librarian_session")) {
    sessionStorage.setItem(
      "libbrigade_librarian_session",
      new Date().toISOString(),
    );
  }
} 

function updateSessionInfo() {
  const sessionInfo = document.getElementById("sessionInfo");

  if (!sessionInfo) {
    return;
  }

  const session = sessionStorage.getItem("libbrigade_librarian_session");

  if (session) {
    const date = new Date(session);

    const name = librarianUser?.name || "Librarian";
    sessionInfo.textContent =
      `Logged in as ${name} | Session started: ${date.toLocaleString()}`;
  }
}

function renderActivities() {
  const activityList = document.getElementById("activityList");
  if (!activityList) {
    return;
  }
  activityList.innerHTML = "";
  if (libraryTransactions.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No recent activity";
    activityList.appendChild(li);
    return;
  }

  libraryTransactions.slice(0, 10).forEach(function (transaction) {
    const li = document.createElement("li");
    const dateValue = transaction.returnDate || transaction.issueDate;
    const date = dateValue ? new Date(dateValue) : null;
    const user = transaction.user;
    const book = transaction.book;
    const action = transaction.status === "returned"
      ? "Returned"
      : transaction.status === "overdue"
        ? "Overdue"
        : "Issued";
    let text = user && user.name ? user.name + " - " : "";
    text += action;
    if (book) {
      text += ' "' + book.title + '"';
    }
    if (date && !Number.isNaN(date.getTime())) {
      text += " (" + date.toLocaleString() + ")";
    }
    li.textContent = text;

    activityList.appendChild(li);
  });
}

function renderTransactions() {
  const transactionList = document.getElementById("transactionList");

  if (!transactionList) {
    return;
  }

  transactionList.innerHTML = "";

  if (libraryTransactions.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 8;
    cell.textContent = "No transactions found.";
    row.appendChild(cell);
    transactionList.appendChild(row);

    return;
  }

  const statusLabels = {
    issued: "Issued",
    overdue: "Overdue",
    returned: "Returned",
  };

  libraryTransactions.slice().reverse().forEach(function (transaction) {
    const student = transaction.user;
    const book = transaction.book || libraryBooks.find((item) =>
      String(item.id) === String(transaction.bookId),
    );

    const row = document.createElement("tr");
    const values = [
      transaction.id,
      student
        ? student.name + " (" + (student.institutionalId || student.studentId || "student") + ")"
        : transaction.userId,
      book ? book.title : transaction.bookId,
      transaction.issueDate,
      transaction.dueDate,
      transaction.returnDate || "—",
    ];

    values.forEach(function (value) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "transaction-status " + transaction.status;
    status.textContent = statusLabels[transaction.status] || transaction.status;
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const fineCell = document.createElement("td");
    fineCell.textContent = "₹" + (Number(transaction.fine) || 0);
    row.appendChild(fineCell);

    transactionList.appendChild(row);
  });
}
// ============================================================
// 7. DASHBOARD
// ============================================================

function updateDashboard() {
  // Total UNIQUE books
  const totalBooks = libraryBooks.length;
  // Available copies
  let availableCopies = 0;
  libraryBooks.forEach(function (book) {
    availableCopies += Number(book.availableCopies) || 0;
  });

  // Total physical copies

  let totalCopies = 0;
  libraryBooks.forEach(function (book) {
    totalCopies += Number(book.totalCopies) || 0;
  });

  // Issued copies

  const issuedCopies = Math.max(totalCopies - availableCopies, 0);

  // Overdue transactions
  const overdueBooks = libraryTransactions.filter(function (transaction) {
    return transaction.status === "overdue";
  }).length;

  const totalElement = document.getElementById("totalBooks");
  const availableElement = document.getElementById("availableBooks");
  const issuedElement = document.getElementById("issuedBooks");
  const overdueElement = document.getElementById("overdueBooks");
  if (totalElement) {
    totalElement.textContent = totalBooks;
  }
  if (availableElement) {
    availableElement.textContent = availableCopies;
  }

  if (issuedElement) {
    issuedElement.textContent = issuedCopies;
  }

  if (overdueElement) {
    overdueElement.textContent = overdueBooks;
  }

  updateAnalytics();
}

// ============================================================
// 8. ANALYTICS
// ============================================================

function updateAnalytics() {
  let totalCopies = 0;
  let availableCopies = 0;
  libraryBooks.forEach(function (book) {
    totalCopies += Number(book.totalCopies) || 0;
    availableCopies += Number(book.availableCopies) || 0;
  });
  const issuedCopies = Math.max(totalCopies - availableCopies, 0);
  const availableNumber = document.getElementById("analyticsAvailable");
  const issuedNumber = document.getElementById("analyticsIssued");
  if (availableNumber) {
    availableNumber.textContent = availableCopies;
  }
  if (issuedNumber) {
    issuedNumber.textContent = issuedCopies;
  }
  const availableBar = document.getElementById("availableBar");
  const issuedBar = document.getElementById("issuedBar");
  if (totalCopies > 0) {
    if (availableBar) {
      availableBar.style.width = (availableCopies / totalCopies) * 100 + "%";
    }
    if (issuedBar) {
      issuedBar.style.width = (issuedCopies / totalCopies) * 100 + "%";
    }
  }
  renderCategoryAnalytics();
}

// ============================================================
// 9. CATEGORY ANALYTICS
// ============================================================

function renderCategoryAnalytics() {
  const container = document.getElementById("categoryAnalytics");
  if (!container) {
    return;
  }
  container.innerHTML = "";
  const categoryCounts = {};

  libraryBooks.forEach(function (book) {
    const category = book.category || "Other";
    const copies = Number(book.totalCopies) || 0;
    if (categoryCounts[category] === undefined) {
      categoryCounts[category] = 0;
    }
    categoryCounts[category] += copies;
  });
  const entries = Object.entries(categoryCounts);
  if (entries.length === 0) {
    container.innerHTML = "<p>No category data available.</p>";
    return;
  }
  let totalCopies = 0;
  entries.forEach(function (entry) {
    totalCopies += entry[1];
  });
  entries.forEach(function (entry) {
    const category = entry[0];
    const count = entry[1];
    const percentage = totalCopies > 0 ? (count / totalCopies) * 100 : 0;
    const item = document.createElement("div");
    item.className = "category-item";
    item.innerHTML = `
                <div class="category-header">
                    <span>
                        ${category}
                    </span>

                    <span>
                        ${count}
                    </span>

                </div>

                <div class="category-bar-container">

                    <div
                        class="category-bar"
                        style="width:${percentage}%">
                    </div>

                </div>

            `;

    container.appendChild(item);
  });
}

// 10. RENDER BOOKS
// ============================================================

function renderBooks() {
  const bookList = document.getElementById("bookList");

  if (!bookList) {
    return;
  }

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const statusFilter = document.getElementById("statusFilter");
  const sortBooks = document.getElementById("sortBooks");

  const searchText = searchInput
    ? searchInput.value.toLowerCase().trim()
    : "";

  const category = categoryFilter ? categoryFilter.value : "all";
  const status = statusFilter ? statusFilter.value : "all";
  const sort = sortBooks ? sortBooks.value : "none";

  let filteredBooks = libraryBooks.filter(function (book) {
    const title = String(book.title || "").toLowerCase();
    const author = String(book.author || "").toLowerCase();
    const isbn = String(book.isbn || "").toLowerCase();
    const publisher = String(book.publisher || "").toLowerCase();

    const matchesSearch =
      title.includes(searchText) ||
      author.includes(searchText) ||
      isbn.includes(searchText) ||
      publisher.includes(searchText);

    const available = Number(book.availableCopies) || 0;
    const total = Number(book.totalCopies) || 0;

    const matchesCategory =
      category === "all" || book.category === category;

    const matchesStatus =
      status === "all" ||
      (status === "available" && available > 0) ||
      (status === "issued" && available < total);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // SORT TITLE A-Z
  if (sort === "titleAZ") {
    filteredBooks.sort(function (a, b) {
      return String(a.title).localeCompare(String(b.title));
    });
  }

  // SORT TITLE Z-A
  if (sort === "titleZA") {
    filteredBooks.sort(function (a, b) {
      return String(b.title).localeCompare(String(a.title));
    });
  }

  // SORT AUTHOR
  if (sort === "author") {
    filteredBooks.sort(function (a, b) {
      return String(a.author).localeCompare(String(b.author));
    });
  }

  bookList.innerHTML = "";

  if (filteredBooks.length === 0) {
    bookList.innerHTML = "<p>No books found.</p>";
    return;
  }

  filteredBooks.forEach(function (book) {
    const card = document.createElement("div");

    card.className = "book-card";

    const total = Number(book.totalCopies) || 0;
    const available = Number(book.availableCopies) || 0;
    const issued = Math.max(total - available, 0);

    const statusText = available > 0 ? "Available" : "Unavailable";

    card.innerHTML = `

      <div class="book-card-content">

        <div class="book-details">

          <h3>
            ${escapeApiHtml(book.title)}
          </h3>

          <p>
            <strong>Author:</strong>
            ${escapeApiHtml(book.author)}
          </p>

          <p>
            <strong>Category:</strong>
            ${escapeApiHtml(book.category)}
          </p>

          <p>
            <strong>ISBN:</strong>
            ${escapeApiHtml(book.isbn)}
          </p>

          <p>
            <strong>Total Copies:</strong>
            ${total}  
          </p>

          <p>
            <strong>Available:</strong>
            ${available}
          </p>

          <p>
            <strong>Issued:</strong>
            ${issued}
          </p>

          <p>
            <strong>Status:</strong>
            ${statusText}
          </p>

          <p>
            <strong>Location:</strong>
            ${escapeApiHtml(book.rack)},
            ${escapeApiHtml(book.shelf)}
          </p>

          ${librarianUser?.role === "librarian" ? `<button
            class="edit-book-btn"
            data-id="${book.id}">
            Edit
          </button>

          <button
            class="delete-book-btn"
            data-id="${book.id}">
            Delete
          </button>` : ""}

        </div>

        <div class="book-cover-container">

          ${getApiBookCoverMarkup(book, `${book.title} cover`, "book-cover")}

        </div>

      </div>

    `;

    bookList.appendChild(card);
  });

  setupBookButtons();
}


// ============================================================
// 11. BOOK BUTTONS
// ============================================================

function setupBookButtons() {
  document.querySelectorAll(".edit-book-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      editBook(button.dataset.id);
    });
  });

  document.querySelectorAll(".delete-book-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      deleteBook(button.dataset.id);
    });
  });
}

// ============================================================
// 12. ADD BOOK
// ============================================================

function addBook(event) {
  event.preventDefault();
  const title = document.getElementById("bookTitle").value.trim();
  const author = document.getElementById("bookAuthor").value.trim();
  const category = document.getElementById("bookCategory").value;
  const isbn = document.getElementById("bookISBN").value.trim();
  const copies = Number(document.getElementById("bookCopies").value);
  const rack = document.getElementById("bookRack").value.trim();
  const shelf = document.getElementById("bookShelf").value.trim();
  const message = document.getElementById("formMessage");
  const form = document.getElementById("addBookForm");
  const submitButton = form.querySelector('[type="submit"]');
  if (submitButton.disabled) return;
  if (
    !title ||
    !author ||
    !category ||
    !isbn ||
    !rack ||
    !shelf ||
    copies < 1
  ) {
    if (message) {
      message.textContent = "Please fill all fields correctly.";
    }

    return;
  }

  submitButton.disabled = true;
  setApiStatus(message, "Saving book…");
  createApiBook({
    title, author, isbn, category, year: new Date().getFullYear(),
    rack, shelf, totalCopies: copies,
    ...(document.getElementById("bookCoverImage").value
      ? {
          coverImage:
            document.getElementById("bookCoverImage").value === "__clear__"
              ? null
              : document.getElementById("bookCoverImage").value,
        }
      : {}),
  }).then(async function () {
    setApiStatus(message, "Book added successfully.", "success");
    form.reset();
    await loadLibrarianBooks();
  }).catch(function (error) {
    setApiStatus(message, error.message, "error");
  }).finally(function () {
    submitButton.disabled = false;
  });
}

// ============================================================
// 13. EDIT BOOK
// ============================================================

function editBook(id) {
  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(id);
  });
  if (!book) {
    return;
  }
  const section = document.getElementById("editSection");
  if (!section) {
    alert("Edit section not found.");
    return;
  }
  section.style.display = "block";
  document.getElementById("editBookId").value = book.id;
  document.getElementById("editBookTitle").value = book.title;
  document.getElementById("editBookAuthor").value = book.author;
  document.getElementById("editBookCategory").value = book.category;
  document.getElementById("editBookISBN").value = book.isbn;
  document.getElementById("editBookCopies").value = book.totalCopies;
  document.getElementById("editBookRack").value = book.rack;
  document.getElementById("editBookShelf").value = book.shelf;
  document.getElementById("editBookCoverImage").value = "";
  section.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// ============================================================
// 14. SAVE EDITED BOOK
// ============================================================

async function saveEditedBook(event) {
  event.preventDefault();

  const id = document.getElementById("editBookId").value;

  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(id);
  });

  if (!book) {
    return;
  }

  const newTotal = Number(document.getElementById("editBookCopies").value);
  const issuedCopies = Number(book.totalCopies) - Number(book.availableCopies);

  if (newTotal < issuedCopies) {
    alert("Total copies cannot be less than currently issued copies.");

    return;
  }
  const message = document.getElementById("editMessage");
  const form = document.getElementById("editBookForm");
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const payload = {
      title: document.getElementById("editBookTitle").value.trim(),
      author: document.getElementById("editBookAuthor").value.trim(),
      category: document.getElementById("editBookCategory").value,
      isbn: document.getElementById("editBookISBN").value.trim(),
      totalCopies: newTotal,
      rack: document.getElementById("editBookRack").value.trim(),
      shelf: document.getElementById("editBookShelf").value.trim(),
    };
    const selectedCover = document.getElementById("editBookCoverImage").value;
    if (selectedCover) {
      payload.coverImage = selectedCover === "__clear__" ? null : selectedCover;
    }
    await updateApiBook(id, payload);
    setApiStatus(message, "Book updated successfully.", "success");
    document.getElementById("editSection").style.display = "none";
    await loadLibrarianBooks();
  } catch (error) {
    setApiStatus(message, error.message, "error");
  } finally {
    button.disabled = false;
  }
}

// ============================================================
// 15. DELETE BOOK
// ============================================================

async function deleteBook(id) {
  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(id);
  });
  if (!book) {
    return;
  }
  if (!confirm(`Are you sure you want to delete "${book.title}"?`)) {
    return;
  }
  try {
    await deleteApiBook(id);
    await loadLibrarianBooks();
  } catch (error) {
    setApiStatus(document.getElementById("bookList"), error.message, "error");
  }
}

// ============================================================
// 16. STUDENT OPTIONS
// ============================================================

function updateStudentOptions() {
  const select = document.getElementById("studentSelect");

  if (!select) {
    return;
  }
  select.value = "";
}

// ============================================================
// 17. ISSUE BOOK OPTIONS
// ============================================================

function updateIssueBookOptions() {
  const select = document.getElementById("issueBookSelect");

  if (!select) {
    return;
  }

  select.innerHTML = `

        <option value="">
            Select Available Book
        </option>

    `;

  libraryBooks.forEach(function (book) {
    if (Number(book.availableCopies) > 0) {
      const option = document.createElement("option");
      option.value = book.id;
      option.textContent = book.title + " - Available: " + book.availableCopies;
      select.appendChild(option);
    }
  });
}

// ============================================================
// 18. ISSUE BOOK
// ============================================================

async function issueBook(event) {
  event.preventDefault();
  const studentSelect = document.getElementById("studentSelect");
  const bookSelect = document.getElementById("issueBookSelect");
  const message = document.getElementById("issueMessage");
  const studentId = studentSelect.value;
  const bookId = bookSelect.value;

  if (!studentId || !bookId) {
    if (message) {
      message.textContent = "Please select a student and a book.";
    }
    return;
  }

  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(bookId);
  });

  if (!isMongoObjectId(studentId)) {
    setApiStatus(message, "Enter the student's MongoDB user ID; demo accounts cannot be issued loans.", "error");
    return;
  }
  if (!book) {
    setApiStatus(message, "Select a valid book.", "error");
    return;
  }

  if (Number(book.availableCopies) <= 0) {
    if (message) {
      message.textContent = "This book is not available.";
    }
    return;
  }

  const form = document.getElementById("issueBookForm");
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  setApiStatus(message, "Issuing book…");
  try {
    await issueApiBook(book.id, studentId);
    setApiStatus(message, `"${book.title}" issued successfully.`, "success");
    form.reset();
    await Promise.all([loadLibrarianBooks(), loadLibrarianTransactions()]);
  } catch (error) {
    setApiStatus(message, error.message, "error");
  } finally {
    button.disabled = false;
  }
}

// ============================================================
// 19. RETURN BOOK OPTIONS
// ============================================================

function updateReturnBookOptions() {
  const select = document.getElementById("returnTransactionSelect");

  if (!select) {
    return;
  }

  select.innerHTML = `

        <option value="">
            Select Issued Book
        </option>

    `;

  libraryTransactions.forEach(function (transaction) {
    if (transaction.status === "issued" || transaction.status === "overdue") {
      const option = document.createElement("option");
      option.value = transaction.id;
      const student = transaction.user;
      const book = transaction.book || libraryBooks.find((item) =>
        String(item.id) === String(transaction.bookId),
      );

      option.textContent =
        (student ? student.name : transaction.userId) +
        " - " +
        (book ? book.title : transaction.bookId);
      select.appendChild(option);
    }
  });
}

// ============================================================
// 20. RETURN BOOK
// ============================================================

async function returnBook(event) {
  event.preventDefault();
  const select = document.getElementById("returnTransactionSelect");
  const message = document.getElementById("returnMessage");
  const transactionId = select.value;

  if (!transactionId) {
    if (message) {
      message.textContent = "Please select an issued book.";
    }

    return;
  }

  const transaction = libraryTransactions.find(function (item) {
    return String(item.id) === String(transactionId);
  });

  if (!transaction) {
    return;
  }

  const form = document.getElementById("returnBookForm");
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  setApiStatus(message, "Returning book…");
  try {
    const returned = await returnApiBook(transaction.id);
    setApiStatus(message, `Book returned. Fine: ₹${Number(returned?.fine) || 0}`, "success");
    form.reset();
    await Promise.all([loadLibrarianBooks(), loadLibrarianTransactions()]);
  } catch (error) {
    setApiStatus(message, error.message, "error");
  } finally {
    button.disabled = false;
  }
}

// ============================================================
// 21. SEARCH / FILTER / SORT
// ============================================================

function setupSearchEvents() {
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const statusFilter = document.getElementById("statusFilter");
  const sortBooks = document.getElementById("sortBooks");

  if (searchInput) searchInput.addEventListener("input", scheduleLibrarianBookSearch);

  if (categoryFilter) categoryFilter.addEventListener("change", loadLibrarianBooks);

  if (statusFilter) statusFilter.addEventListener("change", renderBooks);

  if (sortBooks) sortBooks.addEventListener("change", loadLibrarianBooks);
}

let librarianSearchTimer;
let librarianBookRequestId = 0;

function scheduleLibrarianBookSearch() {
  clearTimeout(librarianSearchTimer);
  librarianSearchTimer = setTimeout(loadLibrarianBooks, 250);
}

async function loadLibrarianBooks() {
  const requestId = ++librarianBookRequestId;
  const list = document.getElementById("bookList");
  setApiLoading(list, true);
  list.innerHTML = "<p>Loading books…</p>";
  try {
    const sortValue = document.getElementById("sortBooks")?.value || "titleAZ";
    const result = await listApiBooks({
      search: document.getElementById("searchInput")?.value.trim(),
      category: document.getElementById("categoryFilter")?.value === "all"
        ? ""
        : document.getElementById("categoryFilter")?.value,
      sortBy: sortValue === "author" ? "author" : "title",
      order: sortValue === "titleZA" ? "desc" : "asc",
    });
    if (requestId !== librarianBookRequestId) return;
    libraryBooks = result.items;
    renderBooks();
    updateDashboard();
    updateIssueBookOptions();
  } catch (error) {
    if (requestId !== librarianBookRequestId) return;
    list.innerHTML = `<p role="alert">${escapeLibrarianText(error.message)}</p>`;
  } finally {
    if (requestId === librarianBookRequestId) setApiLoading(list, false);
  }
}

async function loadLibrarianTransactions() {
  const list = document.getElementById("transactionList");
  setApiLoading(list, true);
  try {
    libraryTransactions = await listApiTransactions();
    renderTransactions();
    renderActivities();
    updateDashboard();
    updateReturnBookOptions();
  } catch (error) {
    list.innerHTML = `<tr><td colspan="8" role="alert">${escapeLibrarianText(error.message)}</td></tr>`;
    libraryTransactions = [];
    renderActivities();
    updateReturnBookOptions();
  } finally {
    setApiLoading(list, false);
  }
}

function renderBookRequests() {
  const container = document.getElementById("bookRequestsList");
  if (!container) return;

  container.replaceChildren();
  if (libraryBookRequests.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No book requests found.";
    container.appendChild(empty);
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "transaction-table-wrapper";
  const table = document.createElement("table");
  table.className = "transaction-table";
  const header = table.createTHead().insertRow();
  ["Student", "Book", "Requested", "Status", "Action"].forEach((label) => {
    const cell = document.createElement("th");
    cell.textContent = label;
    header.appendChild(cell);
  });
  const body = table.createTBody();

  libraryBookRequests.forEach((request) => {
    const row = body.insertRow();
    const student = request.user;
    const values = [
      student
        ? `${student.name} (${student.institutionalId || "student"})`
        : String(request.userId || "Student"),
      request.book?.title || "Book unavailable",
      request.requestDate ? new Date(request.requestDate).toLocaleDateString() : "—",
    ];
    values.forEach((value) => {
      const cell = row.insertCell();
      cell.textContent = value;
    });

    const statusCell = row.insertCell();
    const status = document.createElement("span");
    status.className = `transaction-status request-${request.status}`;
    status.textContent =
      request.status.charAt(0).toUpperCase() + request.status.slice(1);
    statusCell.appendChild(status);

    const actionCell = row.insertCell();
    if (request.status === "pending") {
      for (const decision of ["approve", "reject"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = decision === "approve" ? "primary-button green-button" : "secondary-button";
        button.dataset.requestId = request.id;
        button.dataset.requestDecision = decision;
        button.textContent = decision === "approve" ? "Approve" : "Reject";
        actionCell.appendChild(button);
      }
    } else {
      actionCell.textContent = "—";
    }
  });

  wrapper.appendChild(table);
  container.appendChild(wrapper);
}

async function loadLibrarianBookRequests() {
  const container = document.getElementById("bookRequestsList");
  setApiLoading(container, true);
  if (container) container.innerHTML = '<p class="empty-state">Loading book requests…</p>';
  try {
    libraryBookRequests = await listApiBookRequests();
    renderBookRequests();
  } catch (error) {
    libraryBookRequests = [];
    if (container) {
      container.innerHTML = `<p class="empty-state" role="alert">${escapeLibrarianText(error.message)}</p>`;
    }
  } finally {
    setApiLoading(container, false);
  }
}

async function reviewBookRequest(requestId, decision, button) {
  if (!isMongoObjectId(requestId) || !button || button.disabled) return;
  const message = document.getElementById("bookRequestsMessage");
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  setApiStatus(message, decision === "approve" ? "Approving request…" : "Rejecting request…");
  try {
    await reviewApiBookRequest(requestId, decision);
    setApiStatus(
      message,
      decision === "approve" ? "Book request approved and issued." : "Book request rejected.",
      "success",
    );
    await Promise.all([
      loadLibrarianBookRequests(),
      ...(decision === "approve"
        ? [loadLibrarianBooks(), loadLibrarianTransactions()]
        : []),
    ]);
  } catch (error) {
    setApiStatus(message, error.message, "error");
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

function escapeLibrarianText(value) {
  return escapeApiHtml(value || "Please try again.");
}

// ============================================================
// 22. VIEW ALL
// ============================================================

function setupViewBooksButton() {
  const button = document.getElementById("viewBooksBtn");

  if (!button) {
    return;
  }

  button.addEventListener("click", function () {
    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");
    const statusFilter = document.getElementById("statusFilter");
    const sortBooks = document.getElementById("sortBooks");

    if (searchInput) {
      searchInput.value = "";
    }

    if (categoryFilter) {
      categoryFilter.value = "all";
    }

    if (statusFilter) {
      statusFilter.value = "all";
    }

    if (sortBooks) {
      sortBooks.value = "none";
    }

    loadLibrarianBooks();
  });
}

// ============================================================
// 23. QUICK ACTIONS
// ============================================================

function setupQuickActions() {
  const addButton = document.getElementById("addBookBtn");
  const issueButton = document.getElementById("issueBookBtn");
  const returnButton = document.getElementById("returnBookBtn");

  if (addButton) {
    addButton.addEventListener("click", function () {
      const form = document.getElementById("addBookForm");

      if (form) {
        form.scrollIntoView({
          behavior: "smooth",
        });
      }
    });
  }

  if (issueButton) {
    issueButton.addEventListener("click", function () {
      const form = document.getElementById("issueBookForm");

      if (form) {
        form.scrollIntoView({
          behavior: "smooth",
        });
      }
    });
  }

  if (returnButton) {
    returnButton.addEventListener("click", function () {
      const form = document.getElementById("returnBookForm");

      if (form) {
        form.scrollIntoView({
          behavior: "smooth",
        });
      }
    });
  }
}

// ============================================================
// ============================================================
// 24. ISBN LOOKUP
// ============================================================

async function findBookByISBN() {
  const isbnInput = document.getElementById("bookISBN");
  const titleInput = document.getElementById("bookTitle");
  const authorInput = document.getElementById("bookAuthor");
  const message = document.getElementById("apiMessage");

  if (!isbnInput) {
    return;
  }

  const isbn = isbnInput.value.trim().replace(/[-\s]/g, "");

  if (!isbn) {
    if (message) {
      message.textContent = "Please enter an ISBN.";
    }
    return;
  }

  // CHECK LOCAL DATABASE FIRST

  const localBook = libraryBooks.find(function (book) {

    const bookISBN = String(book.isbn || "")
      .trim()
      .replace(/[-\s]/g, "");

    return bookISBN === isbn;
  });

  if (localBook) {

    if (titleInput) {
      titleInput.value = localBook.title || "";
    }

    if (authorInput) {
      authorInput.value = localBook.author || "";
    }

    if (message) {
      message.textContent = "Book already exists in library.";
    }

    return;
  }

  // SEARCH OPENLIBRARY

  if (message) {
    message.textContent = "Searching online book database...";
  }

  try {

    const response = await fetch(
      `https://openlibrary.org/isbn/${isbn}.json`
    );

    if (!response.ok) {
      throw new Error("Book not found.");
    }

    const data = await response.json();

    // TITLE

    if (titleInput) {
      titleInput.value = data.title || "";
    }

    // AUTHOR

    if (
      authorInput &&
      data.authors &&
      data.authors.length > 0
    ) {

      const authorKey = data.authors[0].key;

      const authorResponse = await fetch(
        `https://openlibrary.org${authorKey}.json`
      );

      if (authorResponse.ok) {

        const authorData = await authorResponse.json();

        if (authorData.name) {
          authorInput.value = authorData.name;
        }
      }
    }

    if (message) {
      message.textContent =
        "Book details fetched successfully.";
    }

  } catch (error) {

    console.error("ISBN lookup error:", error);

    if (message) {
      message.textContent =
        "Book not found in library or online database.";
    }
  }
}

// ============================================================
// 25. EVENT LISTENERS
// ============================================================

function setupEventListeners() {
  // ADD BOOK

  const addForm = document.getElementById("addBookForm");
  if (addForm && librarianUser.role === "librarian") {
    addForm.addEventListener("submit", addBook);
  }

  // EDIT BOOK

  const editForm = document.getElementById("editBookForm");
  if (editForm && librarianUser.role === "librarian") {
    editForm.addEventListener("submit", saveEditedBook);
  }

  // ISSUE BOOK

  const issueForm = document.getElementById("issueBookForm");
  if (issueForm) {
    issueForm.addEventListener("submit", issueBook);
  }

  // RETURN BOOK

  const returnForm = document.getElementById("returnBookForm");
  if (returnForm) {
    returnForm.addEventListener("submit", returnBook);
  }

  const requestList = document.getElementById("bookRequestsList");
  if (requestList) {
    requestList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-request-id][data-request-decision]");
      if (button) {
        reviewBookRequest(
          button.dataset.requestId,
          button.dataset.requestDecision,
          button,
        );
      }
    });
  }

  // SEARCH

  setupSearchEvents();

  // VIEW BOOKS

  setupViewBooksButton();

  // QUICK ACTIONS

  setupQuickActions();

  // ISBN BUTTON

  const findButton = document.getElementById("findBookBtn");

  if (findButton) {
    findButton.addEventListener("click", findBookByISBN);
  }

  // CANCEL EDIT

  const cancelButton = document.getElementById("cancelEditBtn");

  if (cancelButton) {
    cancelButton.addEventListener("click", function () {
      const section = document.getElementById("editSection");

      if (section) {
        section.style.display = "none";
      }
    });
  }
}

// ============================================================
// 26. INITIALIZE
// ============================================================x

async function initializeDashboard() {
  try {
    if (!(await requireAuthenticatedRole("librarian"))) {
      return;
    }
  } catch (error) {
    if (error.status !== 401) {
      redirectToLogin("connection");
    }
    return;
  }

  librarianUser = getCurrentUser();
  const displayName = librarianUser.name || "Librarian";
  const profileName = document.querySelector("#topProfile .profile-text strong");
  const sidebarName = document.querySelector(".sidebar-profile .profile-details strong");
  const profileAvatar = document.querySelector("#topProfile .profile-avatar");
  const sidebarAvatar = document.querySelector(".sidebar-profile .profile-avatar span");
  const welcomeHeading = document.querySelector(".hero-section h1");
  const supportContact = document.getElementById("librarianSupportContact");
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  if (profileName) profileName.textContent = displayName;
  if (sidebarName) sidebarName.textContent = displayName;
  if (profileAvatar) profileAvatar.textContent = initials;
  if (sidebarAvatar) sidebarAvatar.textContent = initials;
  if (welcomeHeading) welcomeHeading.textContent = `Welcome back, ${displayName}!`;
  if (supportContact) supportContact.textContent = displayName;
  document.body.classList.remove("auth-pending");
  createSession();
  updateSessionInfo();
  const addSection = document.getElementById("add-book");
  if (addSection && librarianUser.role !== "librarian") {
    addSection.hidden = true;
  }
  const addBookButton = document.getElementById("addBookBtn");
  if (addBookButton && librarianUser.role !== "librarian") {
    addBookButton.hidden = true;
  }
  const editSection = document.getElementById("editSection");
  if (editSection && librarianUser.role !== "librarian") {
    editSection.hidden = true;
  }
  updateStudentOptions();
  setupEventListeners();
  const addCoverSelect = document.getElementById("bookCoverImage");
  if (addCoverSelect) {
    addCoverSelect.innerHTML = getApiBookCoverOptionsHtml();
  }
  const editCoverSelect = document.getElementById("editBookCoverImage");
  if (editCoverSelect) {
    editCoverSelect.innerHTML = getApiBookCoverOptionsHtml("", "Keep current cover");
  }
  await Promise.all([
    loadLibrarianBooks(),
    loadLibrarianTransactions(),
    loadLibrarianBookRequests(),
  ]);
}
// ============================================================
// 27. DOM READY
// ============================================================
document.addEventListener("DOMContentLoaded", initializeDashboard);

// ============================================================
// LOGOUT - NEHA KAPOOR PROFILE
// ============================================================

document.addEventListener("DOMContentLoaded", function () {
  const topProfile = document.getElementById("topProfile");
  const logoutOption = document.getElementById("logoutOption");

  // --------------------------------------------------------
  // CLICK ON NEHA KAPOOR
  // SHOW / HIDE LOGOUT
  // --------------------------------------------------------

  if (topProfile && logoutOption) {
    topProfile.addEventListener("click", function (event) {
      event.stopPropagation();
      topProfile.classList.toggle("open");
    });

    // ----------------------------------------------------
    // LOGOUT BUTTON
    // ----------------------------------------------------

    logoutOption.addEventListener("click", function (event) {
      event.stopPropagation();

      // Close profile menu

      topProfile.classList.remove("open");

      logoutUser();
    });
    // ----------------------------------------------------
    // CLICK ANYWHERE OUTSIDE
    // HIDE LOGOUT
    // ----------------------------------------------------
    document.addEventListener("click", function () {
      topProfile.classList.remove("open");
    });
  }
});

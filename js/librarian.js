// ============================================================
// LIBBRIGADE - LIBRARIAN DASHBOARD
// SHARED DATA + LOCAL STORAGE + ISBN LOOKUP
// ============================================================

// ============================================================
// 1. LOAD DATA FROM LOCAL STORAGE
// ============================================================

function loadData(storageKey, defaultData) {
  const savedData = localStorage.getItem(storageKey);

  // If data already exists in LocalStorage
  if (savedData) {
    try {
      const parsedData = JSON.parse(savedData);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    } catch (error) {
      console.error("LocalStorage read error:", error);
    }
  }

  // First time:
  // Copy data from data/*.js

  const initialData = JSON.parse(JSON.stringify(defaultData));

  // Save initial data

  localStorage.setItem(storageKey, JSON.stringify(initialData));

  return initialData;
}

// ============================================================
// 2. DATA
// ============================================================

let libraryBooks = loadData("libbrigade_books", books);

let libraryTransactions = loadData("libbrigade_transactions", transactions);

let libraryActivities = loadData("libbrigade_activities", activities);

// Keep library dates in the local calendar. ISO date strings are parsed as UTC
// in JavaScript, which can otherwise mark a book overdue partway through its due date.
function getLocalDateString(date) {
  const value = date || new Date();

  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

function getLocalStartOfDay(dateValue) {
  if (typeof dateValue === "string") {
    const parts = dateValue.split("-").map(Number);

    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  return new Date(
    dateValue.getFullYear(),
    dateValue.getMonth(),
    dateValue.getDate(),
  );
}

function calculateFine(dueDate, completedDate) {
  const due = getLocalStartOfDay(dueDate);
  const completed = getLocalStartOfDay(completedDate || new Date());
  const daysLate = Math.max(
    Math.floor((completed.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)),
    0,
  );

  return daysLate * 10;
}

// ============================================================
// 3. SAVE DATA
// ============================================================

function saveBooks() {
  localStorage.setItem("libbrigade_books", JSON.stringify(libraryBooks));
}

function saveTransactions() {
  localStorage.setItem(
    "libbrigade_transactions",
    JSON.stringify(libraryTransactions),
  );
}

function saveActivities() {
  localStorage.setItem(
    "libbrigade_activities",
    JSON.stringify(libraryActivities),
  );
}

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

    sessionInfo.textContent =
      "Logged in as: Librarian | Session started: " + date.toLocaleString();
  }
}

// ============================================================
// 5. ACTIVITY
// ============================================================

function addActivity(userId, action, bookId) {
  const newActivity = {
    id: "ACT" + Date.now(),

    userId: userId || "L001",

    action: action,

    bookId: bookId || null,

    timestamp: new Date().toISOString(),

    performedBy: "L001",
  };

  libraryActivities.unshift(newActivity);

  libraryActivities = libraryActivities.slice(0, 10);

  saveActivities();

  renderActivities();
}

function renderActivities() {
  const activityList = document.getElementById("activityList");

  if (!activityList) {
    return;
  }

  activityList.innerHTML = "";

  if (libraryActivities.length === 0) {
    const li = document.createElement("li");

    li.textContent = "No recent activity";

    activityList.appendChild(li);

    return;
  }

  libraryActivities.slice(0, 10).forEach(function (activity) {
    const li = document.createElement("li");

    const date = new Date(activity.timestamp);

    const user = users.find(function (user) {
      return user.id === activity.userId;
    });

    const book = libraryBooks.find(function (book) {
      return String(book.id) === String(activity.bookId);
    });

    let text = activity.action;

    if (user) {
      text = user.name + " - " + text;
    }

    if (book) {
      text += ' "' + book.title + '"';
    }

    text += " (" + date.toLocaleString() + ")";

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
    const student = users.find(function (user) {
      return user.id === transaction.userId;
    });

    const book = libraryBooks.find(function (item) {
      return String(item.id) === String(transaction.bookId);
    });

    const row = document.createElement("tr");
    const values = [
      transaction.id,
      student
        ? student.name + " (" + student.studentId + ")"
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
// 6. UPDATE OVERDUE
// ============================================================

function updateOverdueTransactions() {
  const today = getLocalStartOfDay(new Date());

  let changed = false;

  libraryTransactions.forEach(function (transaction) {
    if (transaction.status === "issued" || transaction.status === "overdue") {
      const dueDate = getLocalStartOfDay(transaction.dueDate);
      const isOverdue = today > dueDate;
      const updatedStatus = isOverdue ? "overdue" : "issued";
      const updatedFine = isOverdue ? calculateFine(transaction.dueDate, today) : 0;

      if (
        transaction.status !== updatedStatus ||
        Number(transaction.fine) !== updatedFine
      ) {
        transaction.status = updatedStatus;
        transaction.fine = updatedFine;
        changed = true;
      }
    }
  });

  if (changed) {
    saveTransactions();
  }
}

// ============================================================
// 7. DASHBOARD
// ============================================================

function updateDashboard() {
  updateOverdueTransactions();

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

// ============================================================
// 10. RENDER BOOKS
// ============================================================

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

    const matchesSearch =
      title.includes(searchText) ||
      author.includes(searchText) ||
      isbn.includes(searchText);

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
            ${book.title}
          </h3>

          <p>
            <strong>Author:</strong>
            ${book.author}
          </p>

          <p>
            <strong>Category:</strong>
            ${book.category}
          </p>

          <p>
            <strong>ISBN:</strong>
            ${book.isbn}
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
            ${book.rack},
            ${book.shelf}
          </p>

          <button
            class="edit-book-btn"
            data-id="${book.id}">
            Edit
          </button>

          <button
            class="delete-book-btn"
            data-id="${book.id}">
            Delete
          </button>

        </div>

        <div class="book-cover-container">

          <img
            src="${book.cover}"
            alt="${book.title} cover"
            class="book-cover"
          >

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

  // CHECK DUPLICATE ISBN

  const duplicate = libraryBooks.some(function (book) {
    return String(book.isbn) === isbn;
  });

  if (duplicate) {
    if (message) {
      message.textContent = "A book with this ISBN already exists.";
    }

    return;
  }

  // GENERATE BOOK ID

  let nextNumber = libraryBooks.length + 1;

  let newId = "B" + String(nextNumber).padStart(3, "0");

  while (
    libraryBooks.some(function (book) {
      return book.id === newId;
    })
  ) {
    nextNumber++;

    newId = "B" + String(nextNumber).padStart(3, "0");
  }

  const newBook = {
    id: newId,

    title: title,

    author: author,

    isbn: isbn,

    category: category,

    year: new Date().getFullYear(),

    publisher: "",

    description: "",

    shelf: shelf,

    rack: rack,

    floor: 1,

    totalCopies: copies,

    availableCopies: copies,

    rating: 0,

    popularity: 0,

    status: "available",

    cover: "",
  };

  libraryBooks.push(newBook);

  saveBooks();

  addActivity("L001", "Added Book", newBook.id);

  if (message) {
    message.textContent = "Book added successfully.";
  }

  document.getElementById("addBookForm").reset();

  renderBooks();

  updateDashboard();

  updateIssueBookOptions();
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

  section.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// ============================================================
// 14. SAVE EDITED BOOK
// ============================================================

function saveEditedBook(event) {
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

  book.title = document.getElementById("editBookTitle").value.trim();

  book.author = document.getElementById("editBookAuthor").value.trim();

  book.category = document.getElementById("editBookCategory").value;

  book.isbn = document.getElementById("editBookISBN").value.trim();

  book.totalCopies = newTotal;

  book.availableCopies = newTotal - issuedCopies;

  book.rack = document.getElementById("editBookRack").value.trim();

  book.shelf = document.getElementById("editBookShelf").value.trim();

  book.status = book.availableCopies > 0 ? "available" : "unavailable";

  saveBooks();

  addActivity("L001", "Updated Book", book.id);

  renderBooks();

  updateDashboard();

  updateIssueBookOptions();

  const section = document.getElementById("editSection");

  if (section) {
    section.style.display = "none";
  }

  const message = document.getElementById("editMessage");

  if (message) {
    message.textContent = "Book updated successfully.";
  }
}

// ============================================================
// 15. DELETE BOOK
// ============================================================

function deleteBook(id) {
  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(id);
  });

  if (!book) {
    return;
  }

  const issuedCopies = Number(book.totalCopies) - Number(book.availableCopies);

  if (issuedCopies > 0) {
    alert("This book cannot be deleted because copies are currently issued.");

    return;
  }

  if (!confirm(`Are you sure you want to delete "${book.title}"?`)) {
    return;
  }

  libraryBooks = libraryBooks.filter(function (item) {
    return String(item.id) !== String(id);
  });

  saveBooks();

  addActivity("L001", "Deleted Book", book.id);

  renderBooks();

  updateDashboard();

  updateIssueBookOptions();
}

// ============================================================
// 16. STUDENT OPTIONS
// ============================================================

function updateStudentOptions() {
  const select = document.getElementById("studentSelect");

  if (!select) {
    return;
  }

  select.innerHTML = `

        <option value="">
            Select Student
        </option>

    `;

  const students = users.filter(function (user) {
    return user.role === "student" && user.status === "active";
  });

  students.forEach(function (student) {
    const option = document.createElement("option");

    option.value = student.id;

    option.textContent = student.name + " (" + student.studentId + ")";

    select.appendChild(option);
  });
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

function issueBook(event) {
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

  const student = users.find(function (user) {
    return user.id === studentId;
  });

  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(bookId);
  });

  if (!student || !book) {
    return;
  }

  if (Number(book.availableCopies) <= 0) {
    if (message) {
      message.textContent = "This book is not available.";
    }

    return;
  }

  book.availableCopies--;

  book.status = book.availableCopies > 0 ? "available" : "unavailable";

  const issueDate = new Date();

  const dueDate = new Date();

  dueDate.setDate(dueDate.getDate() + 14);

  const newTransaction = {
    id: "T" + String(libraryTransactions.length + 1).padStart(3, "0"),

    userId: student.id,

    bookId: book.id,

    issueDate: getLocalDateString(issueDate),

    dueDate: getLocalDateString(dueDate),

    returnDate: null,

    status: "issued",

    fine: 0,
  };

  libraryTransactions.push(newTransaction);

  saveBooks();

  saveTransactions();

  addActivity(student.id, "Borrowed Book", book.id);

  if (message) {
    message.textContent = `"${book.title}" issued successfully.`;
  }

  document.getElementById("issueBookForm").reset();

  renderBooks();

  updateDashboard();

  updateIssueBookOptions();

  updateReturnBookOptions();
  renderTransactions();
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

      const student = users.find(function (user) {
        return user.id === transaction.userId;
      });

      const book = libraryBooks.find(function (book) {
        return String(book.id) === String(transaction.bookId);
      });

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

function returnBook(event) {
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

  const book = libraryBooks.find(function (item) {
    return String(item.id) === String(transaction.bookId);
  });

  if (!book) {
    return;
  }

  const returnDate = new Date();

  const fine = calculateFine(transaction.dueDate, returnDate);

  book.availableCopies = Math.min(
    Number(book.availableCopies) + 1,

    Number(book.totalCopies),
  );

  book.status = book.availableCopies > 0 ? "available" : "unavailable";

  transaction.returnDate = getLocalDateString(returnDate);

  transaction.fine = fine;

  transaction.status = "returned";

  saveBooks();

  saveTransactions();

  addActivity(transaction.userId, "Returned Book", transaction.bookId);

  if (message) {
    message.textContent = `"${book.title}" returned successfully. Fine: ₹${fine}`;
  }

  document.getElementById("returnBookForm").reset();

  renderBooks();

  updateDashboard();

  updateIssueBookOptions();

  updateReturnBookOptions();
  renderTransactions();
}

// ============================================================
// 21. SEARCH / FILTER / SORT
// ============================================================

function setupSearchEvents() {
  const searchInput = document.getElementById("searchInput");

  const categoryFilter = document.getElementById("categoryFilter");

  const statusFilter = document.getElementById("statusFilter");

  const sortBooks = document.getElementById("sortBooks");

  if (searchInput) {
    searchInput.addEventListener("input", renderBooks);
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", renderBooks);
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", renderBooks);
  }

  if (sortBooks) {
    sortBooks.addEventListener("change", renderBooks);
  }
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

    renderBooks();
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

  // --------------------------------------------------------
  // CLEAN ISBN
  // --------------------------------------------------------

  const isbn = isbnInput.value.trim().replace(/[-\s]/g, "");

  if (!isbn) {
    if (message) {
      message.textContent = "Please enter an ISBN.";
    }

    return;
  }

  // ========================================================
  // STEP 1
  // SEARCH OUR OWN LIBRARY DATA FIRST
  // ========================================================

  const localBook = libraryBooks.find(function (book) {
    const bookISBN = String(book.isbn || "")
      .trim()
      .replace(/[-\s]/g, "");

    return bookISBN === isbn;
  });

  // --------------------------------------------------------
  // FOUND IN books.js / LOCAL STORAGE
  // --------------------------------------------------------

  if (localBook) {
    if (titleInput) {
      titleInput.value = localBook.title || "";
    }

    if (authorInput) {
      authorInput.value = localBook.author || "";
    }

    if (message) {
      message.textContent = "Book found in library database.";
    }

    return;
  }

  // ========================================================
  // STEP 2
  // SEARCH OPENLIBRARY
  // ========================================================

  if (message) {
    message.textContent = "Searching online book database...";
  }

  try {
    const response = await fetch(`https://openlibrary.org/isbn/${isbn}.json`);

    if (!response.ok) {
      throw new Error("Book not found.");
    }

    const data = await response.json();

    // ----------------------------------------------------
    // TITLE
    // ----------------------------------------------------

    if (titleInput) {
      titleInput.value = data.title || "";
    }

    // ----------------------------------------------------
    // AUTHOR
    // ----------------------------------------------------

    if (authorInput && data.authors && data.authors.length > 0) {
      const authorKey = data.authors[0].key;

      const authorResponse = await fetch(
        `https://openlibrary.org${authorKey}.json`,
      );

      if (authorResponse.ok) {
        const authorData = await authorResponse.json();

        authorInput.value = authorData.name || "";
      }
    }

    if (message) {
      message.textContent = "Book details fetched successfully.";
    }
  } catch (error) {
    console.error("ISBN lookup error:", error);

    if (message) {
      message.textContent = "Book not found in library or online database.";
    }
  }
}

// ============================================================
// 25. EVENT LISTENERS
// ============================================================

function setupEventListeners() {
  // ADD BOOK

  const addForm = document.getElementById("addBookForm");

  if (addForm) {
    addForm.addEventListener("submit", addBook);
  }

  // EDIT BOOK

  const editForm = document.getElementById("editBookForm");

  if (editForm) {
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

function initializeDashboard() {
  createSession();
  updateSessionInfo();
  updateOverdueTransactions();
  renderBooks();
  updateDashboard();
  updateStudentOptions();
  updateIssueBookOptions();
  updateReturnBookOptions();
  renderTransactions();
  renderActivities();
  setupEventListeners();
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

      // Clear librarian login session

      sessionStorage.removeItem("libbrigade_librarian_session");

      // Clear other possible login data

      localStorage.removeItem("currentUser");

      localStorage.removeItem("loggedInUser");

      localStorage.removeItem("librarianSession");

      // Close profile menu

      topProfile.classList.remove("open");

      // Go back to login page 

      window.location.href = "../index.html";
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

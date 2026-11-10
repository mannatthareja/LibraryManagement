let adminLibrarians = [];
let adminStudents = [];
let adminBooks = [];
let adminTransactions = [];
let userSaveInProgress = false;
let studentSaveInProgress = false;
function findAdminUser(id) {
    return adminStudents.find(user => String(user.id) === String(id)) ||
        adminLibrarians.find(user => String(user.id) === String(id));
}

function normalizeAdminStudent(user) {
    return {
        ...user,
        id: String(user.id || user._id),
        studentId: user.studentId || user.institutionalId || "",
        employeeId: user.employeeId || user.institutionalId || "",
    };
}
const navItems =
    document.querySelectorAll(".nav-item");

const sections =
    document.querySelectorAll(".content-section");

const modalOverlay =
    document.getElementById("modalOverlay");

const modalTitle =
    document.getElementById("modalTitle");

const modalBody =
    document.getElementById("modalBody");

const closeModalBtn =
    document.getElementById("closeModalBtn");


/* =========================================================
   4. NAVIGATION
========================================================= */

navItems.forEach(function (item) {

    item.addEventListener("click", function () {

        const sectionId =
            item.dataset.section;

        showSection(sectionId);

    });

});


function showSection(sectionId) {

    sections.forEach(function (section) {

        section.classList.remove("active");

    });


    navItems.forEach(function (item) {

        item.classList.remove("active");

    });


    const targetSection =
        document.getElementById(sectionId);


    if (targetSection) {

        targetSection.classList.add("active");

    }


    const activeNav =
        document.querySelector(
            `.nav-item[data-section="${sectionId}"]`
        );


    if (activeNav) {

        activeNav.classList.add("active");

    }


    // Refresh the selected section

    if (sectionId === "dashboard") {

        renderDashboard();

    }

    else if (sectionId === "students") {
        loadAdminStudents();

    }

    else if (sectionId === "librarians") {
        loadAdminLibrarians();

    }

    else if (sectionId === "books") {

        renderBooks();

    }

    else if (sectionId === "transactions") {

        renderTransactions();

    }

}
function renderDashboard() {

    const librarians = adminLibrarians;


    const totalBooks =
        adminBooks.length;


    const availableCopies =
        adminBooks.reduce(
            function (total, book) {

                return total +
                    Number(book.availableCopies || 0);

            },
            0
        );


    const issuedBooks =
        adminTransactions.filter(
            function (transaction) {

                return transaction.status === "issued";

            }
        ).length;


    const overdueBooks =
        adminTransactions.filter(
            function (transaction) {

                return transaction.status === "overdue";

            }
        ).length;


    const totalFines =
        adminTransactions.reduce(
            function (total, transaction) {

                return total +
                    Number(transaction.fine || 0);

            },
            0
        );


    document.getElementById(
        "totalStudents"
    ).textContent = adminStudents.length;


    document.getElementById(
        "totalBooks"
    ).textContent = totalBooks;


    document.getElementById(
        "totalLibrarians"
    ).textContent = librarians.length;


    document.getElementById(
        "availableCopies"
    ).textContent = availableCopies;


    document.getElementById(
        "issuedBooks"
    ).textContent = issuedBooks;


    document.getElementById(
        "overdueBooks"
    ).textContent = overdueBooks;


    document.getElementById(
        "totalFines"
    ).textContent = `₹${totalFines}`;


    renderRecentTransactions();

    renderBookAvailability();

}
function renderRecentTransactions() {

    const container =
        document.getElementById(
            "recentTransactions"
        );


    if (adminTransactions.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                No transactions found.
            </div>
        `;

        return;

    }


    const recentTransactions =
        [...adminTransactions]
            .slice(-5)
            .reverse();


    container.innerHTML =
        recentTransactions.map(
            function (transaction) {

                const user =
                    findAdminUser(transaction.userId) || transaction.user;


                const book =
                    adminBooks.find(
                        function (item) {

                            return String(item.id) ===
                                String(transaction.bookId);
                        }
                    ) || transaction.book;


                return `

                    <div class="recent-transaction">

                        <strong>
                            ${escapeHTML(
                                user
                                    ? user.name
                                    : "Unknown User"
                            )}
                        </strong>

                        <div class="transaction-book">

                            ${escapeHTML(
                                book
                                    ? book.title
                                    : "Unknown Book"
                            )}

                        </div>

                        <span class="
                            status-badge
                            status-${transaction.status}
                        ">

                            ${capitalize(
                                transaction.status
                            )}

                        </span>

                    </div>

                `;

            }
        ).join("");

}
function renderBookAvailability() {

    const container =
        document.getElementById(
            "bookAvailability"
        );


    const availableBooks =
        adminBooks.filter(
            function (book) {

                return book.status === "available";

            }
        ).length;


    const unavailableBooks =
        adminBooks.filter(
            function (book) {

                return book.status === "unavailable";

            }
        ).length;


    container.innerHTML = `

        <div class="availability-item available">

            <strong>
                ${availableBooks}
            </strong>

            <span>
                books currently available
            </span>

        </div>


        <div class="availability-item unavailable">

            <strong>
                ${unavailableBooks}
            </strong>

            <span>
                books currently unavailable
            </span>

        </div>

    `;

}

function renderStudents() {
    const tbody =
        document.getElementById(
            "studentsTableBody"
        );

    if (!tbody) return;

    const search =
        document.getElementById(
            "studentSearch"
        ).value
            .trim()
            .toLowerCase();


    const status =
        document.getElementById(
            "studentStatusFilter"
        ).value;


    const sort =
        document.getElementById(
            "studentSort"
        ).value;


    let studentList = [...adminStudents];

    studentList =
        studentList.filter(
            function (student) {

                const text = `

                    ${student.name}
                    ${student.email}
                    ${student.studentId}
                    ${student.department}

                `.toLowerCase();


                return text.includes(search);

            }
        );
    if (status !== "all") {

        studentList =
            studentList.filter(
                function (student) {

                    return student.status === status;

                }
            );

    }

    if (sort === "semester") {

        studentList.sort(
            function (a, b) {

                return Number(a.semester) -
                    Number(b.semester);

            }
        );

    }

    else if (sort === "joinedDate") {

        studentList.sort(
            function (a, b) {

                return new Date(a.joinedDate) -
                    new Date(b.joinedDate);

            }
        );

    }

    else {

        studentList.sort(
            function (a, b) {

                return a.name.localeCompare(
                    b.name
                );

            }
        );

    }

    if (studentList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="7">

                    <div class="empty-state">
                        No students found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }

tbody.innerHTML =
    studentList.map(
        function (student) {

            return `

                <tr>

                    <td>
                        ${escapeHTML(
                            student.studentId
                        )}
                    </td>

                    <td>
                        <strong>
                            ${escapeHTML(
                                student.name
                            )}
                        </strong>
                    </td>

                    <td>
                        ${escapeHTML(
                            student.email
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            student.department
                        )}
                    </td>

                    <td>
                        ${escapeHTML(student.semester)}
                    </td>

                    <td>

                        <span class="
                            status-badge
                            status-${student.status}
                        ">

                            ${capitalize(
                                student.status
                            )}

                        </span>

                    </td>

                    <td>

                        <div class="action-buttons">

                            <button
                                type="button"
                                class="action-btn edit-btn"
                                data-action="edit-student"
                                data-id="${student.id}">

                                Edit

                            </button>

                            <button
                                type="button"
                                class="action-btn delete-btn"
                                data-action="delete-user"
                                data-id="${student.id}">

                                Delete

                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }
    ).join("");

}

async function loadAdminLibrarians() {
    const tbody = document.getElementById("librariansTableBody");
    const message = document.getElementById("librariansApiMessage");
    if (tbody) {
        tbody.setAttribute("aria-busy", "true");
        tbody.innerHTML = '<tr><td colspan="6">Loading librarians…</td></tr>';
    }
    if (message) setApiStatus(message, "Loading librarians…");
    try {
        const result = await apiRequest("/api/users?role=librarian");
        adminLibrarians = Array.isArray(result?.items)
            ? result.items.map(normalizeAdminStudent)
            : [];
        renderLibrarians();
        renderDashboard();
        if (message) setApiStatus(message, `${adminLibrarians.length} librarians loaded.`, "success");
    } catch (error) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" role="alert">${escapeHTML(error.message)}</td></tr>`;
        if (message) setApiStatus(message, error.message, "error");
    } finally {
        if (tbody) tbody.removeAttribute("aria-busy");
    }
}

async function loadAdminStudents() {
    const tbody = document.getElementById("studentsTableBody");
    const message = document.getElementById("studentsApiMessage");
    if (tbody) {
        tbody.setAttribute("aria-busy", "true");
        tbody.innerHTML = '<tr><td colspan="7">Loading students…</td></tr>';
    }
    if (message) setApiStatus(message, "Loading students…");

    try {
        const result = await apiRequest("/api/users?role=student");
        adminStudents = Array.isArray(result?.items)
            ? result.items.map(normalizeAdminStudent)
            : [];
        renderStudents();
        renderDashboard();
        if (message) setApiStatus(message, `${adminStudents.length} students loaded.`, "success");
    } catch (error) {
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="7" role="alert">${escapeHTML(error.message)}</td></tr>`;
        }
        if (message) setApiStatus(message, error.message, "error");
    } finally {
        if (tbody) tbody.removeAttribute("aria-busy");
    }
}


function renderLibrarians() {

    const tbody =
        document.getElementById(
            "librariansTableBody"
        );


    const search =
        document.getElementById(
            "librarianSearch"
        ).value
            .trim()
            .toLowerCase();


    const status =
        document.getElementById(
            "librarianStatusFilter"
        ).value;


    let librarianList = [...adminLibrarians];

    librarianList =
        librarianList.filter(
            function (librarian) {

                const text = `

                    ${librarian.name}
                    ${librarian.email}
                    ${librarian.employeeId}
                    ${librarian.department}

                `.toLowerCase();


                return text.includes(search);

            }
        );

    if (status !== "all") {

        librarianList =
            librarianList.filter(
                function (librarian) {

                    return librarian.status === status;

                }
            );

    }

    if (librarianList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="6">

                    <div class="empty-state">
                        No librarians found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }

    tbody.innerHTML =
        librarianList.map(
            function (librarian) {

                return `

                    <tr>

                        <td>
                            ${escapeHTML(
                                librarian.employeeId
                            )}
                        </td>

                        <td>
                            <strong>
                                ${escapeHTML(
                                    librarian.name
                                )}
                            </strong>
                        </td>

                        <td>
                            ${escapeHTML(
                                librarian.email
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                librarian.department
                            )}
                        </td>

                        <td>

                            <span class="
                                status-badge
                                status-${librarian.status}
                            ">

                                ${capitalize(
                                    librarian.status
                                )}

                            </span>

                        </td>

                        <td>

                            <div class="action-buttons">

                                <button
                                    type="button"
                                    class="action-btn edit-btn"
                                    data-action="edit-librarian"
                                    data-id="${librarian.id}">

                                    Edit

                                </button>
                                <button
                                    type="button"
                                    class="action-btn delete-btn"
                                    data-action="delete-user"
                                    data-id="${librarian.id}">

                                    Delete

                                </button>

                            </div>

                        </td>

                    </tr>

                `;

            }
        ).join("");

}

function renderBooks() {

    const tbody =
        document.getElementById(
            "booksTableBody"
        );


    const search =
        document.getElementById(
            "bookSearch"
        ).value
            .trim()
            .toLowerCase();


    const category =
        document.getElementById(
            "bookCategoryFilter"
        ).value;


    const status =
        document.getElementById(
            "bookStatusFilter"
        ).value;


    const sort =
        document.getElementById(
            "bookSort"
        ).value;


    let bookList =
        [...adminBooks];

    bookList =
        bookList.filter(
            function (book) {

                const text = `

                    ${book.title}
                    ${book.author}
                    ${book.isbn}

                `.toLowerCase();


                return text.includes(search);

            }
        );

    if (category !== "all") {

        bookList =
            bookList.filter(
                function (book) {

                    return book.category === category;

                }
            );

    }

    if (status !== "all") {

        bookList =
            bookList.filter(
                function (book) {

                    return status === "available"
                        ? Number(book.availableCopies) > 0
                        : Number(book.availableCopies) === 0;

                }
            );

    }

    if (sort === "year") {

        bookList.sort(
            function (a, b) {

                return Number(b.year) -
                    Number(a.year);

            }
        );

    }

    else if (sort === "rating") {

        bookList.sort(
            function (a, b) {

                return Number(b.rating) -
                    Number(a.rating);

            }
        );

    }

    else if (sort === "popularity") {

        bookList.sort(
            function (a, b) {

                return Number(b.popularity) -
                    Number(a.popularity);

            }
        );

    }

    else {

        bookList.sort(
            function (a, b) {

                return a.title.localeCompare(
                    b.title
                );

            }
        );

    }

    if (bookList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="9">

                    <div class="empty-state">
                        No books found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }

    tbody.innerHTML =
        bookList.map(
            function (book) {

                return `

                    <tr>

                        <td>
                            ${escapeHTML(book.catalogId || book.id)}
                        </td>

                        <td>
                            ${getApiBookCoverMarkup(book, `${book.title} cover`, "admin-book-cover")}
                        </td>

                        <td>
                            <strong>
                                ${escapeHTML(
                                    book.title
                                )}
                            </strong>
                        </td>

                        <td>
                            ${escapeHTML(
                                book.author
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                book.category
                            )}
                        </td>

                        <td>
                            ${book.totalCopies}
                        </td>

                        <td>
                            ${book.availableCopies}
                        </td>

                        <td>

                            <span class="
                                status-badge
                                status-${book.status}
                            ">

                                ${capitalize(
                                    book.status
                                )}

                            </span>

                        </td>

                        <td>

                            <div class="action-buttons">

                                <button
                                    type="button"
                                    class="action-btn edit-btn"
                                    data-action="edit-book"
                                    data-id="${book.id}">

                                    Edit

                                </button>


                                <button
                                    type="button"
                                    class="action-btn delete-btn"
                                    data-action="delete-book"
                                    data-id="${book.id}">

                                    Delete

                                </button>

                            </div>

                        </td>

                    </tr>

                `;

            }
        ).join("");

}

function populateBookCategories() {

    const select =
        document.getElementById("bookCategoryFilter");

    if (!select) {
        return;
    }

    const currentValue = select.value;

    select.innerHTML =
        `<option value="all">All Categories</option>`;

    const categories = [
        ...new Set(
            adminBooks.map(function (book) {
                return book.category;
            })
        )
    ];
    categories.sort();

    categories.forEach(function (category) {

        const option =
            document.createElement("option");

        option.value = category;

        option.textContent = category;

        select.appendChild(option);

    });

    // Restore previous selection
    if (categories.includes(currentValue)) {

        select.value = currentValue;

    }

}

function renderTransactions() {

    const tbody =
        document.getElementById(
            "transactionsTableBody"
        );


    const search =
        document.getElementById(
            "transactionSearch"
        ).value
            .trim()
            .toLowerCase();


    const status =
        document.getElementById(
            "transactionStatusFilter"
        ).value;


    let transactionList =
        [...adminTransactions];

    transactionList =
        transactionList.filter(
            function (transaction) {

                const user = findAdminUser(transaction.userId) || transaction.user;


                const book =
                    adminBooks.find(
                        function (item) {

                            return String(item.id) ===
                                String(transaction.bookId);
                        }
                    ) || transaction.book;


                const text = `

                    ${transaction.id}
                    ${user ? user.name : ""}
                    ${book ? book.title : ""}
                    ${transaction.issueDate}
                    ${transaction.dueDate}

                `.toLowerCase();


                return text.includes(search);

            }
        );

    if (status !== "all") {

        transactionList =
            transactionList.filter(
                function (transaction) {

                    return transaction.status ===
                        status;

                }
            );

    }

    if (transactionList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="9">

                    <div class="empty-state">
                        No transactions found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }
    tbody.innerHTML =
        transactionList.map(
            function (transaction) {

                const user = findAdminUser(transaction.userId);


                const book =
                    adminBooks.find(
                        function (item) {

                            return String(item.id) ===
                                String(transaction.bookId);

                        }
                    ) || transaction.book;


                return `

                    <tr>

                        <td>
                            ${escapeHTML(
                                transaction.id
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                user
                                    ? user.name
                                    : transaction.userId || "Unknown"
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                book
                                    ? book.title
                                    : transaction.bookId || "Unknown"
                            )}
                        </td>

                        <td>
                            ${transaction.issueDate}
                        </td>

                        <td>
                            ${transaction.dueDate}
                        </td>

                        <td>
                            ${transaction.returnDate || "-"}
                        </td>

                        <td>

                            <span class="
                                status-badge
                                status-${transaction.status}
                            ">

                                ${capitalize(
                                    transaction.status
                                )}

                            </span>

                        </td>

                        <td>
                            ₹${Number(
                                transaction.fine || 0
                            )}
                        </td>

                        <td>
                            ${transaction.status === "issued" || transaction.status === "overdue"
                                ? `<button type="button" class="action-btn" data-action="return-transaction" data-id="${escapeAttribute(transaction.id)}">Return</button>`
                                : "-"}
                        </td>

                    </tr>

                `;

            }
        ).join("");

}

let adminBookSearchTimer;
let adminBookRequestId = 0;

function scheduleAdminBookSearch() {
    clearTimeout(adminBookSearchTimer);
    adminBookSearchTimer = setTimeout(loadAdminBooks, 250);
}

async function loadAdminBooks() {
    const requestId = ++adminBookRequestId;
    const tbody = document.getElementById("booksTableBody");
    const statusMessage = document.getElementById("booksApiMessage");
    tbody.innerHTML = '<tr>    <td colspan="9">Loading books…</td></tr>';
    tbody.setAttribute("aria-busy", "true");
    setApiStatus(statusMessage, "Loading books…");
    try {
        const sort = document.getElementById("bookSort").value || "title";
        const category = document.getElementById("bookCategoryFilter").value;
        const result = await listApiBooks({
            search: document.getElementById("bookSearch").value.trim(),
            category: category === "all" ? "" : category,
            sortBy: ["year", "rating", "popularity"].includes(sort) ? sort : "title",
            order: sort === "title" ? "asc" : "desc",
        });
        if (requestId !== adminBookRequestId) return;
        adminBooks = result.items;
        populateBookCategories();
        renderBooks();
        renderDashboard();
        setApiStatus(statusMessage, `${result.total} books loaded.`, "success");
    } catch (error) {
        if (requestId !== adminBookRequestId) return;
        tbody.innerHTML = `<tr><td colspan="8" role="alert">${escapeHTML(error.message)}</td></tr>`;
        setApiStatus(statusMessage, error.message, "error");
    } finally {
        if (requestId === adminBookRequestId) tbody.removeAttribute("aria-busy");
    }
}

async function loadAdminTransactions() {
    const tbody = document.getElementById("transactionsTableBody");
    tbody.innerHTML = '<tr><td colspan="9">Loading transactions…</td></tr>';
    tbody.setAttribute("aria-busy", "true");
    try {
        const status = document.getElementById("transactionStatusFilter").value;
        adminTransactions = await listApiTransactions({
            status: status === "all" ? "" : status,
        });
        renderTransactions();
    } catch (error) {
        adminTransactions = [];
        tbody.innerHTML = `<tr><td colspan="9" role="alert">${escapeHTML(error.message)}</td></tr>`;
    } finally {
        tbody.removeAttribute("aria-busy");
    }
}

function openStudentForm(student = null) {

    const editing =
        student !== null;


    modalTitle.textContent =
        editing
            ? "Edit Student"
            : "Add Student";


    modalBody.innerHTML = `

        <form id="studentForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label for="studentId">
                        Student ID
                    </label>

                    <input
                        type="text"
                        id="studentId"
                        value="${editing
                            ? escapeAttribute(student.studentId)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="studentName">
                        Name
                    </label>

                    <input
                        type="text"
                        id="studentName"
                        value="${editing
                            ? escapeAttribute(student.name)
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label for="studentEmail">
                    Email
                </label>

                <input
                    type="email"
                    id="studentEmail"
                    value="${editing
                        ? escapeAttribute(student.email)
                        : ""}"
                    required
                >

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="studentDepartment">
                        Department
                    </label>

                    <input
                        type="text"
                        id="studentDepartment"
                        value="${editing
                            ? escapeAttribute(student.department)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="studentSemester">
                        Semester
                    </label>

                    <input
                        type="number"
                        id="studentSemester"
                        min="1"
                        max="8"
                        value="${editing
                            ? student.semester
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label for="studentPhone">
                    Phone
                </label>

                <input
                    type="tel"
                    id="studentPhone"
                    value="${editing
                        ? escapeAttribute(student.phone)
                        : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label for="studentStatus">
                    Status
                </label>

                <select id="studentStatus">

                    <option
                        value="active"
                        ${editing &&
                        student.status === "active"
                            ? "selected"
                            : ""}>

                        Active

                    </option>

                    <option
                        value="inactive"
                        ${editing &&
                        student.status === "inactive"
                            ? "selected"
                            : ""}>

                        Inactive

                    </option>

                </select>

            </div>


            <div class="form-actions">

                <button
                    type="button"
                    class="cancel-btn"
                    id="cancelStudentBtn">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${editing
                        ? "Update Student"
                        : "Add Student"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document
        .getElementById("cancelStudentBtn")
        .addEventListener(
            "click",
            closeModal
        );


    document
        .getElementById("studentForm")
        .addEventListener(
            "submit",
            function (event) {

                event.preventDefault();
                const submitButton = event.currentTarget.querySelector('button[type="submit"]');
                if (studentSaveInProgress || !submitButton) return;
                submitButton.disabled = true;
                saveStudent(
                    editing
                        ? student.id
                        : null,
                    submitButton
                ).finally(() => {
                    submitButton.disabled = false;
                });

            }
        );

}

async function saveStudent(id, submitButton) {
    if (studentSaveInProgress) return;

    const studentId =
        document.getElementById(
            "studentId"
        ).value.trim();


    const name =
        document.getElementById(
            "studentName"
        ).value.trim();


    const email =
        document.getElementById(
            "studentEmail"
        ).value.trim();


    const department =
        document.getElementById(
            "studentDepartment"
        ).value.trim();


    const semester =
        Number(
            document.getElementById(
                "studentSemester"
            ).value
        );


    const phone =
        document.getElementById(
            "studentPhone"
        ).value.trim();


    const status =
        document.getElementById(
            "studentStatus"
        ).value;


    if (
        !studentId ||
        !name ||
        !email ||
        !department ||
        !phone
    ) {

        alert(
            "Please fill all required fields."
        );

        return;

    }


    if (
        semester < 1 ||
        semester > 8
    ) {

        alert(
            "Semester must be between 1 and 8."
        );

        return;

    }


    if (
        !/^\d{10}$/.test(phone)
    ) {

        alert(
            "Phone number must contain exactly 10 digits."
        );

        return;

    }

    if (!/^\d{10}$/.test(phone)) {
        alert("Phone number must contain exactly 10 digits.");
        return;
    }

    studentSaveInProgress = true;
    const message = document.getElementById("studentsApiMessage");
    const payload = {
        institutionalId: studentId,
        name,
        email,
        department,
        semester,
        phone,
        status,
    };

    try {
        if (message) setApiStatus(message, id ? "Updating student…" : "Creating student…");
        const result = id
            ? await apiRequest(`/api/users/${encodeURIComponent(id)}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            })
            : await apiRequest("/api/users", {
                method: "POST",
                body: JSON.stringify(payload),
            });
        closeModal();
        await loadAdminStudents();
        if (!id && result?.temporaryPassword) {
            setApiStatus(
                message,
                `Student created. Temporary password for ${studentId}: ${result.temporaryPassword}. Copy it now; it will not be shown again.`,
                "success",
            );
        } else if (message) {
            setApiStatus(message, id ? "Student updated successfully." : "Student created successfully.", "success");
        }
    } catch (error) {
        if (message) setApiStatus(message, error.message, "error");
    } finally {
        studentSaveInProgress = false;
        if (submitButton) submitButton.removeAttribute("aria-busy");
    }

}

function editStudent(id) {

    const student = adminStudents.find(user => String(user.id) === String(id));


    if (student) {

        openStudentForm(student);

    }

}


/* =========================================================
   16. LIBRARIAN FORM
========================================================= */

function openLibrarianForm(librarian = null) {

    const editing =
        librarian !== null;


    modalTitle.textContent =
        editing
            ? "Edit Librarian"
            : "Add Librarian";


    modalBody.innerHTML = `

        <form id="librarianForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label for="employeeId">
                        Employee ID
                    </label>

                    <input
                        type="text"
                        id="employeeId"
                        value="${editing
                            ? escapeAttribute(librarian.employeeId)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="librarianName">
                        Name
                    </label>

                    <input
                        type="text"
                        id="librarianName"
                        value="${editing
                            ? escapeAttribute(librarian.name)
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label for="librarianEmail">
                    Email
                </label>

                <input
                    type="email"
                    id="librarianEmail"
                    value="${editing
                        ? escapeAttribute(librarian.email)
                        : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label for="librarianDepartment">
                    Department
                </label>

                <input
                    type="text"
                    id="librarianDepartment"
                    value="${editing
                        ? escapeAttribute(librarian.department)
                        : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label for="librarianStatus">
                    Status
                </label>

                <select id="librarianStatus">

                    <option
                        value="active"
                        ${editing &&
                        librarian.status === "active"
                            ? "selected"
                            : ""}>

                        Active

                    </option>

                    <option
                        value="inactive"
                        ${editing &&
                        librarian.status === "inactive"
                            ? "selected"
                            : ""}>

                        Inactive

                    </option>

                </select>

            </div>


            <div class="form-actions">

                <button
                    type="button"
                    class="cancel-btn"
                    id="cancelLibrarianBtn">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${editing
                        ? "Update Librarian"
                        : "Add Librarian"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document
        .getElementById("cancelLibrarianBtn")
        .addEventListener(
            "click",
            closeModal
        );


    document
        .getElementById("librarianForm")
        .addEventListener(
            "submit",
            function (event) {
                event.preventDefault();
                const button = event.currentTarget.querySelector('button[type="submit"]');
                if (userSaveInProgress || !button) return;
                button.disabled = true;
                button.setAttribute("aria-busy", "true");
                saveLibrarian(editing ? librarian.id : null, button).finally(() => {
                    button.disabled = false;
                    button.removeAttribute("aria-busy");
                });
            }
        );

}

async function saveLibrarian(id, submitButton) {
    if (userSaveInProgress) return;
    const employeeId =
        document.getElementById(
            "employeeId"
        ).value.trim();


    const name =
        document.getElementById(
            "librarianName"
        ).value.trim();


    const email =
        document.getElementById(
            "librarianEmail"
        ).value.trim();


    const department =
        document.getElementById(
            "librarianDepartment"
        ).value.trim();


    const status =
        document.getElementById(
            "librarianStatus"
        ).value;


    if (
        !employeeId ||
        !name ||
        !email ||
        !department
    ) {

        alert(
            "Please fill all required fields."
        );

        return;

    }


    userSaveInProgress = true;
    const message = document.getElementById("librariansApiMessage");
    const payload = {
        institutionalId: employeeId,
        name,
        email,
        department,
        status,
    };
    try {
        if (message) setApiStatus(message, id ? "Updating librarian…" : "Creating librarian…");
        const result = id
            ? await apiRequest(`/api/users/${encodeURIComponent(id)}?role=librarian`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            })
            : await apiRequest("/api/users", {
                method: "POST",
                body: JSON.stringify({ ...payload, role: "librarian" }),
            });
        closeModal();
        await loadAdminLibrarians();
        if (!id && result?.temporaryPassword) {
            setApiStatus(
                message,
                `Librarian created. Temporary password for ${employeeId}: ${result.temporaryPassword}. Copy it now; it will not be shown again.`,
                "success",
            );
        } else if (message) {
            setApiStatus(message, id ? "Librarian updated successfully." : "Librarian created successfully.", "success");
        }
    } catch (error) {
        if (message) setApiStatus(message, error.message, "error");
    } finally {
        userSaveInProgress = false;
        if (submitButton) submitButton.removeAttribute("aria-busy");
    }

}

function editLibrarian(id) {

    const librarian =
        adminLibrarians.find(user => String(user.id) === String(id));


    if (librarian) {

        openLibrarianForm(librarian);

    }

}

async function deleteUser(id, button) {
    const student = adminStudents.find(item => String(item.id) === String(id));
    const librarian = adminLibrarians.find(item => String(item.id) === String(id));
    const user = student || librarian;
    if (!user || !confirm(`Are you sure you want to delete ${user.name}?`)) return;

    if (button) button.disabled = true;
    const message = document.getElementById(
        student ? "studentsApiMessage" : "librariansApiMessage",
    );
    const endpoint = student ? "/api/users" : "/api/users?role=librarian";
    try {
        if (message) setApiStatus(message, `Deleting ${student ? "student" : "librarian"}…`);
        const url = student
            ? `${endpoint}/${encodeURIComponent(id)}`
            : `/api/users/${encodeURIComponent(id)}?role=librarian`;
        await apiRequest(url, {
            method: "DELETE",
        });
        if (student) await loadAdminStudents();
        else await loadAdminLibrarians();
        if (message) setApiStatus(message, `${student ? "Student" : "Librarian"} deleted successfully.`, "success");
    } catch (error) {
        if (message) setApiStatus(message, error.message, "error");
    } finally {
        if (button) button.disabled = false;
    }

}

function openBookForm(book = null) {

    const editing =
        book !== null;


    modalTitle.textContent =
        editing
            ? "Edit Book"
            : "Add Book";


    modalBody.innerHTML = `

        <form id="bookForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label for="bookId">
                        Book ID
                    </label>

                    <input
                        type="text"
                        id="bookId"
                        value="${editing
                            ? escapeAttribute(book.catalogId || book.id)
                            : ""}"
                        required
                        ${editing ? "readonly" : ""}
                    >

                </div>


                <div class="form-group">

                    <label for="bookTitle">
                        Title
                    </label>

                    <input
                        type="text"
                        id="bookTitle"
                        value="${editing
                            ? escapeAttribute(book.title)
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookAuthor">
                        Author
                    </label>

                    <input
                        type="text"
                        id="bookAuthor"
                        value="${editing
                            ? escapeAttribute(book.author)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="bookISBN">
                        ISBN
                    </label>

                    <input
                        type="text"
                        id="bookISBN"
                        value="${editing
                            ? escapeAttribute(book.isbn)
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookCategory">
                        Category
                    </label>

                    <input
                        type="text"
                        id="bookCategory"
                        value="${editing
                            ? escapeAttribute(book.category)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="bookYear">
                        Year
                    </label>

                    <input
                        type="number"
                        id="bookYear"
                        min="1000"
                        max="2100"
                        value="${editing
                            ? book.year
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookPublisher">
                        Publisher
                    </label>

                    <input
                        type="text"
                        id="bookPublisher"
                        value="${editing
                            ? escapeAttribute(book.publisher)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="bookTotalCopies">
                        Total Copies
                    </label>

                    <input
                        type="number"
                        id="bookTotalCopies"
                        min="0"
                        value="${editing
                            ? book.totalCopies
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label for="bookDescription">
                    Description
                </label>

                <textarea
                    id="bookDescription"
                    rows="4"
                >${editing
                    ? escapeHTML(book.description || "")
                    : ""}</textarea>

            </div>

            <div class="form-group">
                <label for="bookCoverImage">Cover image</label>
                <select id="bookCoverImage">
                    ${getApiBookCoverOptionsHtml(
                        editing ? book.coverImage : "",
                        editing ? "Keep current cover" : "Automatic title match",
                    )}
                </select>
            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookShelf">
                        Shelf
                    </label>

                    <input
                        type="text"
                        id="bookShelf"
                        value="${editing
                            ? escapeAttribute(book.shelf)
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label for="bookRack">
                        Rack
                    </label>

                    <input
                        type="text"
                        id="bookRack"
                        value="${editing
                            ? escapeAttribute(book.rack)
                            : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookFloor">
                        Floor
                    </label>

                    <input
                        type="number"
                        id="bookFloor"
                        min="1"
                        value="${editing
                            ? book.floor
                            : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <span>
                        Available copies (read-only): ${editing ? Number(book.availableCopies) : "initialized from total copies"}
                    </span>

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label for="bookRating">
                        Rating
                    </label>

                    <input
                        type="number"
                        id="bookRating"
                        min="0"
                        max="5"
                        step="0.1"
                        value="${editing
                            ? book.rating
                            : "0"}"
                    >

                </div>


                <div class="form-group">

                    <label for="bookPopularity">
                        Popularity
                    </label>

                    <input
                        type="number"
                        id="bookPopularity"
                        min="0"
                        max="100"
                        value="${editing
                            ? book.popularity
                            : "0"}"
                    >

                </div>

            </div>


            <div class="form-actions">

                <button
                    type="button"
                    class="cancel-btn"
                    id="cancelBookBtn">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${editing
                        ? "Update Book"
                        : "Add Book"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document
        .getElementById("cancelBookBtn")
        .addEventListener(
            "click",
            closeModal
        );


    document
        .getElementById("bookForm")
        .addEventListener(
            "submit",
            function (event) {

                event.preventDefault();

                saveBook(
                    editing
                        ? book.id
                        : null
                );

            }
        );

}

async function saveBook(id) {
    const form = document.getElementById("bookForm");
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;

    const catalogId = document.getElementById("bookId").value.trim();
    const payload = {
        catalogId,
        title: document.getElementById("bookTitle").value.trim(),
        author: document.getElementById("bookAuthor").value.trim(),
        isbn: document.getElementById("bookISBN").value.trim(),
        category: document.getElementById("bookCategory").value.trim(),
        year: Number(document.getElementById("bookYear").value),
        publisher: document.getElementById("bookPublisher").value.trim(),
        totalCopies: Number(document.getElementById("bookTotalCopies").value),
        description: document.getElementById("bookDescription").value.trim(),
        shelf: document.getElementById("bookShelf").value.trim(),
        rack: document.getElementById("bookRack").value.trim(),
        floor: Number(document.getElementById("bookFloor").value),
        rating: Number(document.getElementById("bookRating").value),
        popularity: Number(document.getElementById("bookPopularity").value),
    };
    const selectedCover = document.getElementById("bookCoverImage").value;
    if (selectedCover) {
        payload.coverImage = selectedCover === "__clear__" ? null : selectedCover;
    }

    if (!payload.title || !payload.author || !payload.isbn || !payload.category) {
        alert("Please fill all required book fields.");
        return;
    }
    if (!Number.isInteger(payload.totalCopies) || payload.totalCopies < 0) {
        alert("Total copies must be a non-negative integer.");
        return;
    }
    if (!Number.isFinite(payload.rating) || payload.rating < 0 || payload.rating > 5 ||
        !Number.isFinite(payload.popularity) || payload.popularity < 0) {
        alert("Rating or popularity is outside the permitted range.");
        return;
    }

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = id ? "Saving…" : "Adding…";
    try {
        if (id) {
            await updateApiBook(id, payload);
        } else {
            await createApiBook(payload);
        }
        closeModal();
        await loadAdminBooks();
    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.removeAttribute("aria-busy");
    }
}

function editBook(id) {

    const book =
        adminBooks.find(
            function (item) {

                return String(item.id) === String(id);

            }
        );


    if (book) {

        openBookForm(book);

    }

}


/* =========================================================
   24. DELETE BOOK
========================================================= */

async function deleteBook(id) {

    const book =
        adminBooks.find(
            function (item) {

                return String(item.id) === String(id);

            }
        );


    if (!book) {

        return;

    }


    const confirmed =
        confirm(
            `Are you sure you want to delete "${book.title}"?`
        );


    if (!confirmed) {

        return;

    }


    try {
        await deleteApiBook(id);
        await loadAdminBooks();
    } catch (error) {
        alert(error.message);
    }

}

function closeModal() {

    modalOverlay.classList.remove(
        "active"
    );

    modalBody.innerHTML = "";

}


closeModalBtn.addEventListener(
    "click",
    closeModal
);


modalOverlay.addEventListener(
    "click",
    function (event) {

        if (
            event.target ===
            modalOverlay
        ) {

            closeModal();

        }

    }
);

document
    .getElementById("addStudentBtn")
    .addEventListener(
        "click",
        function () {

            openStudentForm();

        }
    );


document
    .getElementById("addLibrarianBtn")
    .addEventListener(
        "click",
        function () {

            openLibrarianForm();

        }
    );


document
    .getElementById("addBookBtn")
    .addEventListener(
        "click",
        function () {

            openBookForm();

        }
    );


/* =========================================================
   27. SEARCH / FILTER EVENTS
========================================================= */


/* STUDENTS */

document
    .getElementById("studentSearch")
    .addEventListener(
        "input",
        renderStudents
    );


document
    .getElementById("studentStatusFilter")
    .addEventListener(
        "change",
        renderStudents
    );


document
    .getElementById("studentSort")
    .addEventListener(
        "change",
        renderStudents
    );


/* LIBRARIANS */

document
    .getElementById("librarianSearch")
    .addEventListener(
        "input",
        renderLibrarians
    );


document
    .getElementById("librarianStatusFilter")
    .addEventListener(
        "change",
        renderLibrarians
    );


/* BOOKS */

document
    .getElementById("bookSearch")
    .addEventListener(
        "input",
        scheduleAdminBookSearch
    );


document
    .getElementById("bookCategoryFilter")
    .addEventListener(
        "change",
        loadAdminBooks
    );


document
    .getElementById("bookStatusFilter")
    .addEventListener(
        "change",
        renderBooks
    );


document
    .getElementById("bookSort")
    .addEventListener(
        "change",
        loadAdminBooks
    );

document
    .getElementById("transactionSearch")
    .addEventListener(
        "input",
        renderTransactions
    );


document
    .getElementById("transactionStatusFilter")
    .addEventListener(
        "change",
        loadAdminTransactions
    );

document.addEventListener(
    "click",
    function (event) {

        const button =
            event.target.closest(
                "[data-action]"
            );


        if (!button) {

            return;

        }


        const action =
            button.dataset.action;


        const id =
            button.dataset.id;


        if (action === "edit-student") {

            editStudent(id);

        }


        else if (
            action === "edit-librarian"
        ) {

            editLibrarian(id);

        }


        else if (
            action === "edit-book"
        ) {

            editBook(id);

        }
        else if (
            action === "delete-user"
        ) {

            deleteUser(id, button);

        }


        else if (
            action === "delete-book"
        ) {

            deleteBook(id);

        }
        else if (action === "return-transaction") {
            returnAdminTransaction(id, button);
        }

    }
);

const viewAllButton =
    document.querySelector(
        ".view-all-btn"
    );


if (viewAllButton) {

    viewAllButton.addEventListener(
        "click",
        function () {

            showSection(
                "transactions"
            );

        }
    );

}

document
    .getElementById("logoutBtn")
    ?.addEventListener(
        "click",
        function () {

            const confirmed =
                confirm(
                    "Are you sure you want to logout?"
                );

document.getElementById("adminIssueBookBtn")?.addEventListener("click", openAdminIssueForm);

function openAdminIssueForm() {
                modalTitle.textContent = "Issue Book";
                modalBody.innerHTML = `
                    <form id="adminIssueForm" class="form">
                        <label class="form-group">
                            Student MongoDB user ID
                            <input id="issueUserId" type="text" autocomplete="off" required>
                        </label>
                        <label class="form-group">
                            Book
                            <select id="issueBookId" required>
                                <option value="">Select an available book</option>
                                ${adminBooks.filter(book => Number(book.availableCopies) > 0).map(book =>
                                    `<option value="${escapeAttribute(book.id)}">${escapeHTML(book.title)} (${Number(book.availableCopies)} available)</option>`
                                ).join("")}
                            </select>
                        </label>
                        <div id="adminIssueMessage" class="form-message" role="status"></div>
                        <div class="form-actions">
                            <button type="button" class="cancel-btn" id="cancelAdminIssue">Cancel</button>
                            <button type="submit" class="primary-btn">Issue Book</button>
                        </div>
                    </form>`;
                modalOverlay.classList.add("active");
                document.getElementById("cancelAdminIssue").addEventListener("click", closeModal);
                document.getElementById("adminIssueForm").addEventListener("submit", async function (event) {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const submit = form.querySelector('[type="submit"]');
                    const message = document.getElementById("adminIssueMessage");
                    const userId = document.getElementById("issueUserId").value.trim();
                    const bookId = document.getElementById("issueBookId").value;
                    if (!isMongoObjectId(userId) || !isMongoObjectId(bookId)) {
                        setApiStatus(message, "Enter a valid MongoDB student ID and select a book.", "error");
                        return;
                    }
                    submit.disabled = true;
                    setApiStatus(message, "Issuing book…");
                    try {
                        await issueApiBook(bookId, userId);
                        closeModal();
                        await Promise.all([loadAdminBooks(), loadAdminTransactions()]);
                    } catch (error) {
                        setApiStatus(message, error.message, "error");
                    } finally {
                        submit.disabled = false;
                    }
                });
}

async function returnAdminTransaction(id, button) {
                if (button.disabled) return;
                button.disabled = true;
                try {
                    await returnApiBook(id);
                    await Promise.all([loadAdminBooks(), loadAdminTransactions()]);
                } catch (error) {
                    alert(error.message);
                } finally {
                    button.disabled = false;
                }
}


            if (confirmed) {
                logoutUser();
            }

        }
    );

function capitalize(text) {

    if (!text) {

        return "";

    }


    return text.charAt(0).toUpperCase() +
        text.slice(1);

}

function escapeHTML(value) {

    if (value === null ||
        value === undefined) {

        return "";

    }


    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}

function escapeAttribute(value) {

    return escapeHTML(value);

}

async function startAdminDashboard() {
    try {
        if (!(await requireAuthenticatedRole("admin"))) return;
    } catch (error) {
        redirectToLogin(error.status === 401 ? "session" : "connection");
        return;
    }
    const adminUser = getCurrentUser();
    const displayName = adminUser?.name || "Administrator";
    const initials = displayName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
    const sidebarName = document.querySelector(".sidebar-profile .profile-details strong");
    const topName = document.querySelector(".admin-btn .admin-info span");
    const sidebarAvatar = document.querySelector(".sidebar-profile .profile-avatar");
    const topAvatar = document.querySelector(".admin-btn .admin-avatar");
    if (sidebarName) sidebarName.textContent = displayName;
    if (topName) topName.textContent = displayName;
    if (sidebarAvatar) sidebarAvatar.textContent = initials;
    if (topAvatar) topAvatar.textContent = initials;
    document.body.classList.remove("auth-pending");
    renderLibrarians();
    await Promise.all([
        loadAdminStudents(),
        loadAdminLibrarians(),
        loadAdminBooks(),
        loadAdminTransactions(),
    ]);
    renderDashboard();
}

startAdminDashboard();
function toggleLogout() {
    const logoutMenu = document.getElementById("logoutMenu");

    if (logoutMenu.style.display === "block") {
        logoutMenu.style.display = "none";
    } else {
        logoutMenu.style.display = "block";
    }
}
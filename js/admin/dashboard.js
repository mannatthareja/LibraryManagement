/* =========================================================
   LIBBRIGADE - ADMIN MODULE
   Vanilla JavaScript
========================================================= */


/* =========================================================
   1. DATA MANAGEMENT
========================================================= */

// Load data from Local Storage if available.
// Otherwise use the original data files.

let adminUsers = loadData("libbrigade_users", users);

let adminBooks = loadData("libbrigade_books", books);

let adminTransactions = loadData(
    "libbrigade_transactions",
    transactions
);


/* =========================================================
   2. LOCAL STORAGE FUNCTIONS
========================================================= */

function loadData(key, defaultData) {

    const savedData = localStorage.getItem(key);

    if (savedData) {

        try {

            return JSON.parse(savedData);

        } catch (error) {

            console.error(
                `Error loading ${key}:`,
                error
            );

            return [...defaultData];

        }

    }

    return [...defaultData];
}


function saveUsers() {

    localStorage.setItem(
        "libbrigade_users",
        JSON.stringify(adminUsers)
    );

}


function saveBooks() {

    localStorage.setItem(
        "libbrigade_books",
        JSON.stringify(adminBooks)
    );

}


function saveTransactions() {

    localStorage.setItem(
        "libbrigade_transactions",
        JSON.stringify(adminTransactions)
    );

}


/* =========================================================
   3. DOM ELEMENTS
========================================================= */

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

        renderStudents();

    }

    else if (sectionId === "librarians") {

        renderLibrarians();

    }

    else if (sectionId === "books") {

        renderBooks();

    }

    else if (sectionId === "transactions") {

        renderTransactions();

    }

}


/* =========================================================
   5. DASHBOARD
========================================================= */

function renderDashboard() {

    const students =
        adminUsers.filter(function (user) {

            return user.role === "student";

        });


    const librarians =
        adminUsers.filter(function (user) {

            return user.role === "librarian";

        });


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
    ).textContent = students.length;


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


/* =========================================================
   6. RECENT TRANSACTIONS
========================================================= */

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
                    adminUsers.find(
                        function (item) {

                            return item.id ===
                                transaction.userId;

                        }
                    );


                const book =
                    adminBooks.find(
                        function (item) {

                            return item.id ===
                                transaction.bookId;

                        }
                    );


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


/* =========================================================
   7. BOOK AVAILABILITY
========================================================= */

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


/* =========================================================
   8. STUDENT MANAGEMENT
========================================================= */

function renderStudents() {

    const tbody =
        document.getElementById(
            "studentsTableBody"
        );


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


    let studentList =
        adminUsers.filter(
            function (user) {

                return user.role === "student";

            }
        );


    /* ================= SEARCH ================= */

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


    /* ================= STATUS FILTER ================= */

    if (status !== "all") {

        studentList =
            studentList.filter(
                function (student) {

                    return student.status === status;

                }
            );

    }


    /* ================= SORT ================= */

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


    /* ================= EMPTY ================= */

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


    /* ================= TABLE ================= */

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
                            ${student.semester}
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
                                    class="action-btn toggle-btn"
                                    data-action="toggle-user"
                                    data-id="${student.id}">

                                    Toggle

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


/* =========================================================
   9. LIBRARIAN MANAGEMENT
========================================================= */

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


    let librarianList =
        adminUsers.filter(
            function (user) {

                return user.role === "librarian";

            }
        );


    /* ================= SEARCH ================= */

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


    /* ================= FILTER ================= */

    if (status !== "all") {

        librarianList =
            librarianList.filter(
                function (librarian) {

                    return librarian.status === status;

                }
            );

    }


    /* ================= EMPTY ================= */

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


    /* ================= TABLE ================= */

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
                                    class="action-btn toggle-btn"
                                    data-action="toggle-user"
                                    data-id="${librarian.id}">

                                    Toggle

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


/* =========================================================
   10. BOOK MANAGEMENT
========================================================= */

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


    /* ================= SEARCH ================= */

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


    /* ================= CATEGORY ================= */

    if (category !== "all") {

        bookList =
            bookList.filter(
                function (book) {

                    return book.category === category;

                }
            );

    }


    /* ================= STATUS ================= */

    if (status !== "all") {

        bookList =
            bookList.filter(
                function (book) {

                    return book.status === status;

                }
            );

    }


    /* ================= SORT ================= */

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


    /* ================= EMPTY ================= */

    if (bookList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="8">

                    <div class="empty-state">
                        No books found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }


    /* ================= TABLE ================= */

    tbody.innerHTML =
        bookList.map(
            function (book) {

                return `

                    <tr>

                        <td>
                            ${escapeHTML(book.id)}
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


/* =========================================================
   11. BOOK CATEGORIES
========================================================= */
/* =========================================================
   11. BOOK CATEGORIES
========================================================= */

function populateBookCategories() {

    const select =
        document.getElementById("bookCategoryFilter");

    if (!select) {
        return;
    }

    // Remember currently selected category
    const currentValue = select.value;

    // Reset dropdown
    select.innerHTML =
        `<option value="all">All Categories</option>`;

    // Get unique categories
    const categories = [
        ...new Set(
            adminBooks.map(function (book) {
                return book.category;
            })
        )
    ];

    // Sort alphabetically
    categories.sort();

    // Add categories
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

/* =========================================================
   12. TRANSACTION MANAGEMENT
========================================================= */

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


    /* ================= SEARCH ================= */

    transactionList =
        transactionList.filter(
            function (transaction) {

                const user =
                    adminUsers.find(
                        function (item) {

                            return item.id ===
                                transaction.userId;

                        }
                    );


                const book =
                    adminBooks.find(
                        function (item) {

                            return item.id ===
                                transaction.bookId;

                        }
                    );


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


    /* ================= STATUS FILTER ================= */

    if (status !== "all") {

        transactionList =
            transactionList.filter(
                function (transaction) {

                    return transaction.status ===
                        status;

                }
            );

    }


    /* ================= EMPTY ================= */

    if (transactionList.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="8">

                    <div class="empty-state">
                        No transactions found.
                    </div>

                </td>

            </tr>

        `;

        return;

    }


    /* ================= TABLE ================= */

    tbody.innerHTML =
        transactionList.map(
            function (transaction) {

                const user =
                    adminUsers.find(
                        function (item) {

                            return item.id ===
                                transaction.userId;

                        }
                    );


                const book =
                    adminBooks.find(
                        function (item) {

                            return item.id ===
                                transaction.bookId;

                        }
                    );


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
                                    : "Unknown"
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                book
                                    ? book.title
                                    : "Unknown"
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

                    </tr>

                `;

            }
        ).join("");

}


/* =========================================================
   13. STUDENT FORM
========================================================= */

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

                saveStudent(
                    editing
                        ? student.id
                        : null
                );

            }
        );

}


/* =========================================================
   14. SAVE STUDENT
========================================================= */

function saveStudent(id) {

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


    // Prevent duplicate Student IDs

    const duplicateId =
        adminUsers.some(
            function (user) {

                return user.studentId === studentId &&
                    user.id !== id;

            }
        );


    if (duplicateId) {

        alert(
            "This Student ID already exists."
        );

        return;

    }


    if (id) {

        const student =
            adminUsers.find(
                function (user) {

                    return user.id === id;

                }
            );


        if (!student) {

            return;

        }


        student.studentId = studentId;

        student.name = name;

        student.email = email;

        student.department = department;

        student.semester = semester;

        student.phone = phone;

        student.status = status;

    }

    else {

        const newStudent = {

            id: generateId("U"),

            name: name,

            email: email,

            password: "Student@123",

            role: "student",

            studentId: studentId,

            department: department,

            semester: semester,

            phone: phone,

            status: status,

            joinedDate: getToday()

        };


        adminUsers.push(newStudent);

    }


    saveUsers();

    closeModal();

    renderStudents();

    renderDashboard();

}


/* =========================================================
   15. EDIT STUDENT
========================================================= */

function editStudent(id) {

    const student =
        adminUsers.find(
            function (user) {

                return user.id === id;

            }
        );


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

                saveLibrarian(
                    editing
                        ? librarian.id
                        : null
                );

            }
        );

}


/* =========================================================
   17. SAVE LIBRARIAN
========================================================= */

function saveLibrarian(id) {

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


    // Prevent duplicate Employee IDs

    const duplicateId =
        adminUsers.some(
            function (user) {

                return user.employeeId === employeeId &&
                    user.id !== id;

            }
        );


    if (duplicateId) {

        alert(
            "This Employee ID already exists."
        );

        return;

    }


    if (id) {

        const librarian =
            adminUsers.find(
                function (user) {

                    return user.id === id;

                }
            );


        if (!librarian) {

            return;

        }


        librarian.employeeId = employeeId;

        librarian.name = name;

        librarian.email = email;

        librarian.department = department;

        librarian.status = status;

    }

    else {

        const newLibrarian = {

            id: generateId("L"),

            name: name,

            email: email,

            password: "Lib@123",

            role: "librarian",

            employeeId: employeeId,

            department: department,

            status: status,

            joinedDate: getToday()

        };


        adminUsers.push(newLibrarian);

    }


    saveUsers();

    closeModal();

    renderLibrarians();

    renderDashboard();

}


/* =========================================================
   18. EDIT LIBRARIAN
========================================================= */

function editLibrarian(id) {

    const librarian =
        adminUsers.find(
            function (user) {

                return user.id === id;

            }
        );


    if (librarian) {

        openLibrarianForm(librarian);

    }

}


/* =========================================================
   19. TOGGLE USER STATUS
========================================================= */

function toggleUserStatus(id) {

    const user =
        adminUsers.find(
            function (item) {

                return item.id === id;

            }
        );


    if (!user) {

        return;

    }


    user.status =
        user.status === "active"
            ? "inactive"
            : "active";


    saveUsers();

    renderStudents();

    renderLibrarians();

    renderDashboard();

}


/* =========================================================
   20. DELETE USER
========================================================= */

function deleteUser(id) {

    const user =
        adminUsers.find(
            function (item) {

                return item.id === id;

            }
        );


    if (!user) {

        return;

    }


    // Check transaction history

    const hasTransactions =
        adminTransactions.some(
            function (transaction) {

                return transaction.userId === id;

            }
        );


    if (hasTransactions) {

        alert(
            "This user has transaction history and cannot be deleted."
        );

        return;

    }


    const confirmed =
        confirm(
            `Are you sure you want to delete ${user.name}?`
        );


    if (!confirmed) {

        return;

    }


    adminUsers =
        adminUsers.filter(
            function (item) {

                return item.id !== id;

            }
        );


    saveUsers();

    renderStudents();

    renderLibrarians();

    renderDashboard();

}


/* =========================================================
   21. BOOK FORM
========================================================= */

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
                            ? escapeAttribute(book.id)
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
                        min="1"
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

                    <label for="bookAvailableCopies">
                        Available Copies
                    </label>

                    <input
                        type="number"
                        id="bookAvailableCopies"
                        min="0"
                        value="${editing
                            ? book.availableCopies
                            : ""}"
                        required
                    >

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


            <div class="form-group">

                <label for="bookStatus">
                    Status
                </label>

                <select id="bookStatus">

                    <option
                        value="available"
                        ${editing &&
                        book.status === "available"
                            ? "selected"
                            : ""}>

                        Available

                    </option>

                    <option
                        value="unavailable"
                        ${editing &&
                        book.status === "unavailable"
                            ? "selected"
                            : ""}>

                        Unavailable

                    </option>

                </select>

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


/* =========================================================
   22. SAVE BOOK
========================================================= */

function saveBook(id) {

    const bookId =
        document.getElementById(
            "bookId"
        ).value.trim();


    const title =
        document.getElementById(
            "bookTitle"
        ).value.trim();


    const author =
        document.getElementById(
            "bookAuthor"
        ).value.trim();


    const isbn =
        document.getElementById(
            "bookISBN"
        ).value.trim();


    const category =
        document.getElementById(
            "bookCategory"
        ).value.trim();


    const year =
        Number(
            document.getElementById(
                "bookYear"
            ).value
        );


    const publisher =
        document.getElementById(
            "bookPublisher"
        ).value.trim();


    const totalCopies =
        Number(
            document.getElementById(
                "bookTotalCopies"
            ).value
        );


    const description =
        document.getElementById(
            "bookDescription"
        ).value.trim();


    const shelf =
        document.getElementById(
            "bookShelf"
        ).value.trim();


    const rack =
        document.getElementById(
            "bookRack"
        ).value.trim();


    const floor =
        Number(
            document.getElementById(
                "bookFloor"
            ).value
        );


    const availableCopies =
        Number(
            document.getElementById(
                "bookAvailableCopies"
            ).value
        );


    const rating =
        Number(
            document.getElementById(
                "bookRating"
            ).value
        );


    const popularity =
        Number(
            document.getElementById(
                "bookPopularity"
            ).value
        );


    let status =
        document.getElementById(
            "bookStatus"
        ).value;


    /* ================= VALIDATION ================= */

    if (
        !bookId ||
        !title ||
        !author ||
        !isbn ||
        !category ||
        !publisher ||
        !shelf ||
        !rack
    ) {

        alert(
            "Please fill all required fields."
        );

        return;

    }


    if (
        !Number.isInteger(totalCopies) ||
        totalCopies < 1
    ) {

        alert(
            "Total copies must be at least 1."
        );

        return;

    }


    if (
        !Number.isInteger(availableCopies) ||
        availableCopies < 0 ||
        availableCopies > totalCopies
    ) {

        alert(
            "Available copies must be between 0 and total copies."
        );

        return;

    }


    if (
        rating < 0 ||
        rating > 5
    ) {

        alert(
            "Rating must be between 0 and 5."
        );

        return;

    }


    if (
        popularity < 0 ||
        popularity > 100
    ) {

        alert(
            "Popularity must be between 0 and 100."
        );

        return;

    }


    /* ================= AUTOMATIC STATUS ================= */

    if (availableCopies === 0) {

        status = "unavailable";

    }

    else {

        status = "available";

    }


    /* ================= DUPLICATE ID ================= */

    const duplicateId =
        adminBooks.some(
            function (book) {

                return book.id === bookId &&
                    book.id !== id;

            }
        );


    if (duplicateId) {

        alert(
            "This Book ID already exists."
        );

        return;

    }


    /* ================= EDIT ================= */

    if (id) {

        const book =
            adminBooks.find(
                function (item) {

                    return item.id === id;

                }
            );


        if (!book) {

            return;

        }


        book.title = title;

        book.author = author;

        book.isbn = isbn;

        book.category = category;

        book.year = year;

        book.publisher = publisher;

        book.description = description;

        book.shelf = shelf;

        book.rack = rack;

        book.floor = floor;

        book.totalCopies = totalCopies;

        book.availableCopies =
            availableCopies;

        book.rating = rating;

        book.popularity =
            popularity;

        book.status = status;

    }


    /* ================= ADD ================= */

    else {

        const newBook = {

            id: bookId,

            title: title,

            author: author,

            isbn: isbn,

            category: category,

            year: year,

            publisher: publisher,

            description: description,

            shelf: shelf,

            rack: rack,

            floor: floor,

            totalCopies: totalCopies,

            availableCopies:
                availableCopies,

            rating: rating,

            popularity:
                popularity,

            status: status,

            cover: ""

        };


        adminBooks.push(newBook);

    }


    saveBooks();

    populateBookCategories();

    closeModal();

    renderBooks();

    renderDashboard();

}


/* =========================================================
   23. EDIT BOOK
========================================================= */

function editBook(id) {

    const book =
        adminBooks.find(
            function (item) {

                return item.id === id;

            }
        );


    if (book) {

        openBookForm(book);

    }

}


/* =========================================================
   24. DELETE BOOK
========================================================= */

function deleteBook(id) {

    const book =
        adminBooks.find(
            function (item) {

                return item.id === id;

            }
        );


    if (!book) {

        return;

    }


    // Do not delete books with transaction history

    const hasTransactions =
        adminTransactions.some(
            function (transaction) {

                return transaction.bookId === id;

            }
        );


    if (hasTransactions) {

        alert(
            "This book has transaction history and cannot be deleted."
        );

        return;

    }


    const confirmed =
        confirm(
            `Are you sure you want to delete "${book.title}"?`
        );


    if (!confirmed) {

        return;

    }


    adminBooks =
        adminBooks.filter(
            function (item) {

                return item.id !== id;

            }
        );


    saveBooks();

    populateBookCategories();

    renderBooks();

    renderDashboard();

}


/* =========================================================
   25. MODAL FUNCTIONS
========================================================= */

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


/* =========================================================
   26. ADD BUTTONS
========================================================= */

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
        renderBooks
    );


document
    .getElementById("bookCategoryFilter")
    .addEventListener(
        "change",
        renderBooks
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
        renderBooks
    );


/* TRANSACTIONS */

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
        renderTransactions
    );


/* =========================================================
   28. TABLE ACTIONS
========================================================= */

/*
   Instead of inline onclick attributes,
   we use event delegation.
*/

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
            action === "toggle-user"
        ) {

            toggleUserStatus(id);

        }


        else if (
            action === "delete-user"
        ) {

            deleteUser(id);

        }


        else if (
            action === "delete-book"
        ) {

            deleteBook(id);

        }

    }
);


/* =========================================================
   29. VIEW ALL TRANSACTIONS
========================================================= */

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


/* =========================================================
   30. LOGOUT
========================================================= */

document
    .getElementById("logoutBtn")
    .addEventListener(
        "click",
        function () {

            const confirmed =
                confirm(
                    "Are you sure you want to logout?"
                );


            if (confirmed) {

                window.location.href =
    "../../login.html";

            }

        }
    );


/* =========================================================
   31. HELPER FUNCTIONS
========================================================= */

function generateId(prefix) {

    return prefix +
        Date.now()
            .toString()
            .slice(-6);

}


function getToday() {

    const date =
        new Date();


    return date
        .toISOString()
        .split("T")[0];

}


function capitalize(text) {

    if (!text) {

        return "";

    }


    return text.charAt(0).toUpperCase() +
        text.slice(1);

}


/* =========================================================
   32. HTML SAFETY HELPERS
========================================================= */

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


/* =========================================================
   33. INITIALIZE ADMIN PANEL
========================================================= */

populateBookCategories();

renderDashboard();

renderStudents();

renderLibrarians();

renderBooks();

renderTransactions();

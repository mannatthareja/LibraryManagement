/* =========================================================
   LIBBRIGADE - ADMIN MODULE
   Vanilla JavaScript
========================================================= */


/* =========================================================
   1. DATA MANAGEMENT
========================================================= */

// Create copies of the original data
let adminUsers = JSON.parse(
    localStorage.getItem("libbrigade_users")
) || [...users];

let adminBooks = JSON.parse(
    localStorage.getItem("libbrigade_books")
) || [...books];

let adminTransactions = JSON.parse(
    localStorage.getItem("libbrigade_transactions")
) || [...transactions];


/* =========================================================
   2. SAVE DATA TO LOCAL STORAGE
========================================================= */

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

const navItems = document.querySelectorAll(".nav-item");

const sections = document.querySelectorAll(".content-section");

const modalOverlay = document.getElementById("modalOverlay");

const modalTitle = document.getElementById("modalTitle");

const modalBody = document.getElementById("modalBody");

const closeModalBtn = document.getElementById("closeModalBtn");


/* =========================================================
   4. NAVIGATION
========================================================= */

navItems.forEach(function (item) {

    item.addEventListener("click", function () {

        const targetSection = item.dataset.section;

        showSection(targetSection);

    });

});


function showSection(sectionId) {

    sections.forEach(function (section) {

        section.classList.remove("active");

    });


    navItems.forEach(function (item) {

        item.classList.remove("active");

    });


    const target = document.getElementById(sectionId);

    if (target) {

        target.classList.add("active");

    }


    const activeNav = document.querySelector(
        `.nav-item[data-section="${sectionId}"]`
    );

    if (activeNav) {

        activeNav.classList.add("active");

    }


    // Refresh data when opening a section
    if (sectionId === "dashboard") {

        renderDashboard();

    }

    if (sectionId === "students") {

        renderStudents();

    }

    if (sectionId === "librarians") {

        renderLibrarians();

    }

    if (sectionId === "books") {

        renderBooks();

    }

    if (sectionId === "transactions") {

        renderTransactions();

    }

}


/* =========================================================
   5. DASHBOARD
========================================================= */

function renderDashboard() {

    const students = adminUsers.filter(function (user) {

        return user.role === "student";

    });


    const librarians = adminUsers.filter(function (user) {

        return user.role === "librarian";

    });


    const totalBooks = adminBooks.length;


    const availableCopies = adminBooks.reduce(
        function (total, book) {

            return total + Number(book.availableCopies);

        },
        0
    );


    const issuedBooks = adminTransactions.filter(
        function (transaction) {

            return transaction.status === "issued";

        }
    ).length;


    const overdueBooks = adminTransactions.filter(
        function (transaction) {

            return transaction.status === "overdue";

        }
    ).length;


    const totalFines = adminTransactions.reduce(
        function (total, transaction) {

            return total + Number(transaction.fine || 0);

        },
        0
    );


    document.getElementById("totalStudents").textContent =
        students.length;

    document.getElementById("totalBooks").textContent =
        totalBooks;

    document.getElementById("totalLibrarians").textContent =
        librarians.length;

    document.getElementById("availableCopies").textContent =
        availableCopies;

    document.getElementById("issuedBooks").textContent =
        issuedBooks;

    document.getElementById("overdueBooks").textContent =
        overdueBooks;

    document.getElementById("totalFines").textContent =
        `₹${totalFines}`;


    renderRecentTransactions();

    renderBookAvailability();

}


/* =========================================================
   6. RECENT TRANSACTIONS
========================================================= */

function renderRecentTransactions() {

    const container =
        document.getElementById("recentTransactions");


    if (adminTransactions.length === 0) {

        container.innerHTML =
            `<div class="empty-state">
                No transactions found.
            </div>`;

        return;

    }


    const recentTransactions =
        adminTransactions.slice(-5).reverse();


    container.innerHTML = recentTransactions.map(
        function (transaction) {

            const user = adminUsers.find(
                function (item) {

                    return item.id === transaction.userId;

                }
            );


            const book = adminBooks.find(
                function (item) {

                    return item.id === transaction.bookId;

                }
            );


            return `
                <div style="
                    padding: 12px 0;
                    border-bottom: 1px solid #f1f5f9;
                ">

                    <strong>
                        ${user ? user.name : "Unknown User"}
                    </strong>

                    <div style="
                        font-size: 13px;
                        color: #6b7280;
                        margin-top: 4px;
                    ">

                        ${book ? book.title : "Unknown Book"}

                    </div>

                    <span class="status-badge status-${transaction.status}">

                        ${transaction.status}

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
        document.getElementById("bookAvailability");


    const availableBooks =
        adminBooks.filter(function (book) {

            return book.status === "available";

        }).length;


    const unavailableBooks =
        adminBooks.filter(function (book) {

            return book.status === "unavailable";

        }).length;


    container.innerHTML = `

        <div style="
            padding: 15px;
            background: #f0fdf4;
            border-radius: 8px;
            margin-bottom: 12px;
        ">

            <strong>${availableBooks}</strong>

            <span style="color:#6b7280;">
                books currently available
            </span>

        </div>


        <div style="
            padding: 15px;
            background: #fef2f2;
            border-radius: 8px;
        ">

            <strong>${unavailableBooks}</strong>

            <span style="color:#6b7280;">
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
        document.getElementById("studentsTableBody");


    const search =
        document.getElementById("studentSearch").value
            .toLowerCase();


    const status =
        document.getElementById("studentStatusFilter").value;


    const sort =
        document.getElementById("studentSort").value;


    let students =
        adminUsers.filter(function (user) {

            return user.role === "student";

        });


    // Search
    students = students.filter(function (student) {

        const searchableText = `

            ${student.name}
            ${student.email}
            ${student.studentId}
            ${student.department}

        `.toLowerCase();


        return searchableText.includes(search);

    });


    // Filter
    if (status !== "all") {

        students = students.filter(function (student) {

            return student.status === status;

        });

    }


    // Sort
    students.sort(function (a, b) {

        if (sort === "semester") {

            return Number(a.semester) -
                   Number(b.semester);

        }


        if (sort === "joinedDate") {

            return new Date(a.joinedDate) -
                   new Date(b.joinedDate);

        }


        return a.name.localeCompare(b.name);

    });


    if (students.length === 0) {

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


    tbody.innerHTML = students.map(
        function (student) {

            return `

                <tr>

                    <td>${student.studentId}</td>

                    <td>
                        <strong>${student.name}</strong>
                    </td>

                    <td>${student.email}</td>

                    <td>${student.department}</td>

                    <td>${student.semester}</td>

                    <td>

                        <span class="
                            status-badge
                            status-${student.status}
                        ">

                            ${student.status}

                        </span>

                    </td>

                    <td>

                        <div class="action-buttons">

                            <button
                                class="action-btn edit-btn"
                                onclick="editStudent('${student.id}')">

                                Edit

                            </button>


                            <button
                                class="action-btn toggle-btn"
                                onclick="toggleUserStatus('${student.id}')">

                                Toggle

                            </button>


                            <button
                                class="action-btn delete-btn"
                                onclick="deleteUser('${student.id}')">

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
        document.getElementById("librariansTableBody");


    const search =
        document.getElementById("librarianSearch").value
            .toLowerCase();


    const status =
        document.getElementById("librarianStatusFilter").value;


    let librarians =
        adminUsers.filter(function (user) {

            return user.role === "librarian";

        });


    librarians = librarians.filter(function (librarian) {

        const searchableText = `

            ${librarian.name}
            ${librarian.email}
            ${librarian.employeeId}
            ${librarian.department}

        `.toLowerCase();


        return searchableText.includes(search);

    });


    if (status !== "all") {

        librarians = librarians.filter(function (librarian) {

            return librarian.status === status;

        });

    }


    if (librarians.length === 0) {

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


    tbody.innerHTML = librarians.map(
        function (librarian) {

            return `

                <tr>

                    <td>${librarian.employeeId}</td>

                    <td>
                        <strong>${librarian.name}</strong>
                    </td>

                    <td>${librarian.email}</td>

                    <td>${librarian.department}</td>

                    <td>

                        <span class="
                            status-badge
                            status-${librarian.status}
                        ">

                            ${librarian.status}

                        </span>

                    </td>

                    <td>

                        <div class="action-buttons">

                            <button
                                class="action-btn edit-btn"
                                onclick="editLibrarian('${librarian.id}')">

                                Edit

                            </button>


                            <button
                                class="action-btn toggle-btn"
                                onclick="toggleUserStatus('${librarian.id}')">

                                Toggle

                            </button>


                            <button
                                class="action-btn delete-btn"
                                onclick="deleteUser('${librarian.id}')">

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
        document.getElementById("booksTableBody");


    const search =
        document.getElementById("bookSearch").value
            .toLowerCase();


    const category =
        document.getElementById("bookCategoryFilter").value;


    const status =
        document.getElementById("bookStatusFilter").value;


    const sort =
        document.getElementById("bookSort").value;


    let filteredBooks = [...adminBooks];


    // Search
    filteredBooks = filteredBooks.filter(function (book) {

        const searchableText = `

            ${book.title}
            ${book.author}
            ${book.isbn}

        `.toLowerCase();


        return searchableText.includes(search);

    });


    // Category filter
    if (category !== "all") {

        filteredBooks =
            filteredBooks.filter(function (book) {

                return book.category === category;

            });

    }


    // Status filter
    if (status !== "all") {

        filteredBooks =
            filteredBooks.filter(function (book) {

                return book.status === status;

            });

    }


    // Sort
    filteredBooks.sort(function (a, b) {

        if (sort === "year") {

            return Number(b.year) -
                   Number(a.year);

        }


        if (sort === "rating") {

            return Number(b.rating) -
                   Number(a.rating);

        }


        if (sort === "popularity") {

            return Number(b.popularity) -
                   Number(a.popularity);

        }


        return a.title.localeCompare(b.title);

    });


    if (filteredBooks.length === 0) {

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


    tbody.innerHTML = filteredBooks.map(
        function (book) {

            return `

                <tr>

                    <td>${book.id}</td>

                    <td>
                        <strong>${book.title}</strong>
                    </td>

                    <td>${book.author}</td>

                    <td>${book.category}</td>

                    <td>${book.totalCopies}</td>

                    <td>${book.availableCopies}</td>

                    <td>

                        <span class="
                            status-badge
                            status-${book.status}
                        ">

                            ${book.status}

                        </span>

                    </td>

                    <td>

                        <div class="action-buttons">

                            <button
                                class="action-btn edit-btn"
                                onclick="editBook('${book.id}')">

                                Edit

                            </button>


                            <button
                                class="action-btn delete-btn"
                                onclick="deleteBook('${book.id}')">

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

function populateBookCategories() {

    const select =
        document.getElementById("bookCategoryFilter");


    const categories =
        [...new Set(
            adminBooks.map(function (book) {

                return book.category;

            })
        )];


    categories.sort();


    categories.forEach(function (category) {

        const option =
            document.createElement("option");

        option.value = category;

        option.textContent = category;

        select.appendChild(option);

    });

}


/* =========================================================
   12. TRANSACTION MANAGEMENT
========================================================= */

function renderTransactions() {

    const tbody =
        document.getElementById("transactionsTableBody");


    const search =
        document.getElementById("transactionSearch").value
            .toLowerCase();


    const status =
        document.getElementById("transactionStatusFilter").value;


    let filteredTransactions =
        [...adminTransactions];


    filteredTransactions =
        filteredTransactions.filter(
            function (transaction) {

                const user =
                    adminUsers.find(function (item) {

                        return item.id === transaction.userId;

                    });


                const book =
                    adminBooks.find(function (item) {

                        return item.id === transaction.bookId;

                    });


                const searchableText = `

                    ${transaction.id}
                    ${user ? user.name : ""}
                    ${book ? book.title : ""}

                `.toLowerCase();


                return searchableText.includes(search);

            }
        );


    if (status !== "all") {

        filteredTransactions =
            filteredTransactions.filter(
                function (transaction) {

                    return transaction.status === status;

                }
            );

    }


    if (filteredTransactions.length === 0) {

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


    tbody.innerHTML =
        filteredTransactions.map(
            function (transaction) {

                const user =
                    adminUsers.find(function (item) {

                        return item.id === transaction.userId;

                    });


                const book =
                    adminBooks.find(function (item) {

                        return item.id === transaction.bookId;

                    });


                return `

                    <tr>

                        <td>${transaction.id}</td>

                        <td>
                            ${user ? user.name : "Unknown"}
                        </td>

                        <td>
                            ${book ? book.title : "Unknown"}
                        </td>

                        <td>${transaction.issueDate}</td>

                        <td>${transaction.dueDate}</td>

                        <td>
                            ${transaction.returnDate || "-"}
                        </td>

                        <td>

                            <span class="
                                status-badge
                                status-${transaction.status}
                            ">

                                ${transaction.status}

                            </span>

                        </td>

                        <td>
                            ₹${transaction.fine || 0}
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

    const isEditing = student !== null;


    modalTitle.textContent =
        isEditing ? "Edit Student" : "Add Student";


    modalBody.innerHTML = `

        <form id="studentForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label>
                        Student ID
                    </label>

                    <input
                        type="text"
                        id="studentId"
                        value="${isEditing ? student.studentId : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Name
                    </label>

                    <input
                        type="text"
                        id="studentName"
                        value="${isEditing ? student.name : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label>
                    Email
                </label>

                <input
                    type="email"
                    id="studentEmail"
                    value="${isEditing ? student.email : ""}"
                    required
                >

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Department
                    </label>

                    <input
                        type="text"
                        id="studentDepartment"
                        value="${isEditing ? student.department : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Semester
                    </label>

                    <input
                        type="number"
                        id="studentSemester"
                        min="1"
                        max="8"
                        value="${isEditing ? student.semester : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label>
                    Phone
                </label>

                <input
                    type="tel"
                    id="studentPhone"
                    value="${isEditing ? student.phone : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label>
                    Status
                </label>

                <select id="studentStatus">

                    <option value="active"
                        ${isEditing && student.status === "active"
                            ? "selected"
                            : ""}>

                        Active

                    </option>

                    <option value="inactive"
                        ${isEditing && student.status === "inactive"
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
                    onclick="closeModal()">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${isEditing ? "Update Student" : "Add Student"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document.getElementById("studentForm")
        .addEventListener("submit", function (event) {

            event.preventDefault();

            saveStudent(isEditing ? student.id : null);

        });

}


/* =========================================================
   14. SAVE STUDENT
========================================================= */

function saveStudent(id) {

    const studentId =
        document.getElementById("studentId").value.trim();

    const name =
        document.getElementById("studentName").value.trim();

    const email =
        document.getElementById("studentEmail").value.trim();

    const department =
        document.getElementById("studentDepartment").value.trim();

    const semester =
        Number(document.getElementById("studentSemester").value);

    const phone =
        document.getElementById("studentPhone").value.trim();

    const status =
        document.getElementById("studentStatus").value;


    if (!studentId || !name || !email || !department) {

        alert("Please fill all required fields.");

        return;

    }


    if (semester < 1 || semester > 8) {

        alert("Semester must be between 1 and 8.");

        return;

    }


    if (!/^\d{10}$/.test(phone)) {

        alert("Phone number must contain exactly 10 digits.");

        return;

    }


    if (id) {

        const student =
            adminUsers.find(function (user) {

                return user.id === id;

            });


        student.studentId = studentId;
        student.name = name;
        student.email = email;
        student.department = department;
        student.semester = semester;
        student.phone = phone;
        student.status = status;

    } else {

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
        adminUsers.find(function (user) {

            return user.id === id;

        });


    if (student) {

        openStudentForm(student);

    }

}


/* =========================================================
   16. LIBRARIAN FORM
========================================================= */

function openLibrarianForm(librarian = null) {

    const isEditing = librarian !== null;


    modalTitle.textContent =
        isEditing ? "Edit Librarian" : "Add Librarian";


    modalBody.innerHTML = `

        <form id="librarianForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label>
                        Employee ID
                    </label>

                    <input
                        type="text"
                        id="employeeId"
                        value="${isEditing ? librarian.employeeId : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Name
                    </label>

                    <input
                        type="text"
                        id="librarianName"
                        value="${isEditing ? librarian.name : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label>
                    Email
                </label>

                <input
                    type="email"
                    id="librarianEmail"
                    value="${isEditing ? librarian.email : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label>
                    Department
                </label>

                <input
                    type="text"
                    id="librarianDepartment"
                    value="${isEditing ? librarian.department : ""}"
                    required
                >

            </div>


            <div class="form-group">

                <label>
                    Status
                </label>

                <select id="librarianStatus">

                    <option value="active"
                        ${isEditing && librarian.status === "active"
                            ? "selected"
                            : ""}>

                        Active

                    </option>

                    <option value="inactive"
                        ${isEditing && librarian.status === "inactive"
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
                    onclick="closeModal()">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${isEditing ? "Update Librarian" : "Add Librarian"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document.getElementById("librarianForm")
        .addEventListener("submit", function (event) {

            event.preventDefault();

            saveLibrarian(
                isEditing ? librarian.id : null
            );

        });

}


/* =========================================================
   17. SAVE LIBRARIAN
========================================================= */

function saveLibrarian(id) {

    const employeeId =
        document.getElementById("employeeId").value.trim();

    const name =
        document.getElementById("librarianName").value.trim();

    const email =
        document.getElementById("librarianEmail").value.trim();

    const department =
        document.getElementById("librarianDepartment").value.trim();

    const status =
        document.getElementById("librarianStatus").value;


    if (!employeeId || !name || !email || !department) {

        alert("Please fill all required fields.");

        return;

    }


    if (id) {

        const librarian =
            adminUsers.find(function (user) {

                return user.id === id;

            });


        librarian.employeeId = employeeId;

        librarian.name = name;

        librarian.email = email;

        librarian.department = department;

        librarian.status = status;

    } else {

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
        adminUsers.find(function (user) {

            return user.id === id;

        });


    if (librarian) {

        openLibrarianForm(librarian);

    }

}


/* =========================================================
   19. TOGGLE USER STATUS
========================================================= */

function toggleUserStatus(id) {

    const user =
        adminUsers.find(function (item) {

            return item.id === id;

        });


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
        adminUsers.find(function (item) {

            return item.id === id;

        });


    if (!user) {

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
        adminUsers.filter(function (item) {

            return item.id !== id;

        });


    saveUsers();

    renderStudents();

    renderLibrarians();

    renderDashboard();

}


/* =========================================================
   21. BOOK FORM
========================================================= */

function openBookForm(book = null) {

    const isEditing = book !== null;


    modalTitle.textContent =
        isEditing ? "Edit Book" : "Add Book";


    modalBody.innerHTML = `

        <form id="bookForm" class="form">

            <div class="form-row">

                <div class="form-group">

                    <label>
                        Book ID
                    </label>

                    <input
                        type="text"
                        id="bookId"
                        value="${isEditing ? book.id : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Title
                    </label>

                    <input
                        type="text"
                        id="bookTitle"
                        value="${isEditing ? book.title : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Author
                    </label>

                    <input
                        type="text"
                        id="bookAuthor"
                        value="${isEditing ? book.author : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        ISBN
                    </label>

                    <input
                        type="text"
                        id="bookISBN"
                        value="${isEditing ? book.isbn : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Category
                    </label>

                    <input
                        type="text"
                        id="bookCategory"
                        value="${isEditing ? book.category : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Year
                    </label>

                    <input
                        type="number"
                        id="bookYear"
                        value="${isEditing ? book.year : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Publisher
                    </label>

                    <input
                        type="text"
                        id="bookPublisher"
                        value="${isEditing ? book.publisher : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Total Copies
                    </label>

                    <input
                        type="number"
                        id="bookTotalCopies"
                        min="1"
                        value="${isEditing ? book.totalCopies : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-group">

                <label>
                    Description
                </label>

                <textarea id="bookDescription">${isEditing ? book.description : ""}</textarea>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Shelf
                    </label>

                    <input
                        type="text"
                        id="bookShelf"
                        value="${isEditing ? book.shelf : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Rack
                    </label>

                    <input
                        type="text"
                        id="bookRack"
                        value="${isEditing ? book.rack : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Floor
                    </label>

                    <input
                        type="number"
                        id="bookFloor"
                        min="1"
                        value="${isEditing ? book.floor : ""}"
                        required
                    >

                </div>


                <div class="form-group">

                    <label>
                        Available Copies
                    </label>

                    <input
                        type="number"
                        id="bookAvailableCopies"
                        min="0"
                        value="${isEditing ? book.availableCopies : ""}"
                        required
                    >

                </div>

            </div>


            <div class="form-row">

                <div class="form-group">

                    <label>
                        Rating
                    </label>

                    <input
                        type="number"
                        id="bookRating"
                        min="0"
                        max="5"
                        step="0.1"
                        value="${isEditing ? book.rating : "0"}"
                    >

                </div>


                <div class="form-group">

                    <label>
                        Popularity
                    </label>

                    <input
                        type="number"
                        id="bookPopularity"
                        min="0"
                        max="100"
                        value="${isEditing ? book.popularity : "0"}"
                    >

                </div>

            </div>


            <div class="form-group">

                <label>
                    Status
                </label>

                <select id="bookStatus">

                    <option value="available"
                        ${isEditing && book.status === "available"
                            ? "selected"
                            : ""}>

                        Available

                    </option>

                    <option value="unavailable"
                        ${isEditing && book.status === "unavailable"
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
                    onclick="closeModal()">

                    Cancel

                </button>


                <button
                    type="submit"
                    class="primary-btn">

                    ${isEditing ? "Update Book" : "Add Book"}

                </button>

            </div>

        </form>

    `;


    modalOverlay.classList.add("active");


    document.getElementById("bookForm")
        .addEventListener("submit", function (event) {

            event.preventDefault();

            saveBook(isEditing ? book.id : null);

        });

}


/* =========================================================
   22. SAVE BOOK
========================================================= */

function saveBook(id) {

    const bookId =
        document.getElementById("bookId").value.trim();

    const title =
        document.getElementById("bookTitle").value.trim();

    const author =
        document.getElementById("bookAuthor").value.trim();

    const isbn =
        document.getElementById("bookISBN").value.trim();

    const category =
        document.getElementById("bookCategory").value.trim();

    const year =
        Number(document.getElementById("bookYear").value);

    const publisher =
        document.getElementById("bookPublisher").value.trim();

    const totalCopies =
        Number(document.getElementById("bookTotalCopies").value);

    const description =
        document.getElementById("bookDescription").value.trim();

    const shelf =
        document.getElementById("bookShelf").value.trim();

    const rack =
        document.getElementById("bookRack").value.trim();

    const floor =
        Number(document.getElementById("bookFloor").value);

    const availableCopies =
        Number(
            document.getElementById("bookAvailableCopies").value
        );

    const rating =
        Number(document.getElementById("bookRating").value);

    const popularity =
        Number(
            document.getElementById("bookPopularity").value
        );

    const status =
        document.getElementById("bookStatus").value;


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

        alert("Please fill all required fields.");

        return;

    }


    if (totalCopies < 1) {

        alert("Total copies must be at least 1.");

        return;

    }


    if (
        availableCopies < 0 ||
        availableCopies > totalCopies
    ) {

        alert(
            "Available copies cannot be greater than total copies."
        );

        return;

    }


    if (rating < 0 || rating > 5) {

        alert("Rating must be between 0 and 5.");

        return;

    }


    if (popularity < 0 || popularity > 100) {

        alert("Popularity must be between 0 and 100.");

        return;

    }


    if (id) {

        const book =
            adminBooks.find(function (item) {

                return item.id === id;

            });


        book.id = bookId;
        book.title = title;
        book.author = author;
        book.isbn = isbn;
        book.category = category;
        book.year = year;
        book.publisher = publisher;
        book.totalCopies = totalCopies;
        book.availableCopies = availableCopies;
        book.description = description;
        book.shelf = shelf;
        book.rack = rack;
        book.floor = floor;
        book.rating = rating;
        book.popularity = popularity;
        book.status = status;

    } else {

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

            availableCopies: availableCopies,

            rating: rating,

            popularity: popularity,

            status: status,

            cover: ""

        };


        adminBooks.push(newBook);

    }


    saveBooks();

    closeModal();

    populateBookCategories();

    renderBooks();

    renderDashboard();

}


/* =========================================================
   23. EDIT BOOK
========================================================= */

function editBook(id) {

    const book =
        adminBooks.find(function (item) {

            return item.id === id;

        });


    if (book) {

        openBookForm(book);

    }

}


/* =========================================================
   24. DELETE BOOK
========================================================= */

function deleteBook(id) {

    const book =
        adminBooks.find(function (item) {

            return item.id === id;

        });


    if (!book) {

        return;

    }


    const hasTransaction =
        adminTransactions.some(function (transaction) {

            return transaction.bookId === id;

        });


    if (hasTransaction) {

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
        adminBooks.filter(function (item) {

            return item.id !== id;

        });


    saveBooks();

    populateBookCategories();

    renderBooks();

    renderDashboard();

}


/* =========================================================
   25. MODAL
========================================================= */

function closeModal() {

    modalOverlay.classList.remove("active");

    modalBody.innerHTML = "";

}


/* Close modal button */

closeModalBtn.addEventListener(
    "click",
    closeModal
);


/* Click outside modal */

modalOverlay.addEventListener(
    "click",
    function (event) {

        if (event.target === modalOverlay) {

            closeModal();

        }

    }
);


/* =========================================================
   26. ADD BUTTONS
========================================================= */

document
    .getElementById("addStudentBtn")
    .addEventListener("click", function () {

        openStudentForm();

    });


document
    .getElementById("addLibrarianBtn")
    .addEventListener("click", function () {

        openLibrarianForm();

    });


document
    .getElementById("addBookBtn")
    .addEventListener("click", function () {

        openBookForm();

    });


/* =========================================================
   27. SEARCH / FILTER EVENTS
========================================================= */

document
    .getElementById("studentSearch")
    .addEventListener("input", renderStudents);


document
    .getElementById("studentStatusFilter")
    .addEventListener("change", renderStudents);


document
    .getElementById("studentSort")
    .addEventListener("change", renderStudents);


document
    .getElementById("librarianSearch")
    .addEventListener("input", renderLibrarians);


document
    .getElementById("librarianStatusFilter")
    .addEventListener("change", renderLibrarians);


document
    .getElementById("bookSearch")
    .addEventListener("input", renderBooks);


document
    .getElementById("bookCategoryFilter")
    .addEventListener("change", renderBooks);


document
    .getElementById("bookStatusFilter")
    .addEventListener("change", renderBooks);


document
    .getElementById("bookSort")
    .addEventListener("change", renderBooks);


document
    .getElementById("transactionSearch")
    .addEventListener("input", renderTransactions);


document
    .getElementById("transactionStatusFilter")
    .addEventListener("change", renderTransactions);


/* =========================================================
   28. VIEW ALL TRANSACTIONS
========================================================= */

document
    .querySelector(".view-all-btn")
    .addEventListener("click", function () {

        showSection("transactions");

    });


/* =========================================================
   29. LOGOUT
========================================================= */

document
    .getElementById("logoutBtn")
    .addEventListener("click", function () {

        const confirmed =
            confirm("Are you sure you want to logout?");


        if (confirmed) {

            window.location.href = "../login.html";

        }

    });


/* =========================================================
   30. HELPER FUNCTIONS
========================================================= */

function generateId(prefix) {

    return prefix +
        Date.now().toString().slice(-5);

}


function getToday() {

    const date = new Date();

    return date.toISOString().split("T")[0];

}


/* =========================================================
   31. INITIALIZE APPLICATION
========================================================= */

populateBookCategories();

renderDashboard();

renderStudents();

renderLibrarians();

renderBooks();

renderTransactions();
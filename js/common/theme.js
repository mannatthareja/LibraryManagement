function displayAnnouncements() {
  const announcementList = document.getElementById("announcementList");
  announcementList.innerHTML = "";

  /*
        notifications contains both:

        - personal notifications
        - library announcements

        We only want public announcements
        on the Home page.
    */

  const announcements = notifications.filter(function (notification) {
    return notification.type === "announcement";
  });

  announcements.forEach(function (notification) {
    const item = document.createElement("div");

    item.classList.add("announcement-item");

    item.innerHTML = `

            <span class="announcement-dot"></span>

            ${notification.message}

            <span class="announcement-time">
                ${notification.date}
            </span>

        `;

    announcementList.appendChild(item);
  });
}

/* =========================================
   2. DISPLAY RECENTLY ADDED BOOKS
   ========================================= */

function displayRecentBooks() {
  const bookContainer = document.getElementById("bookContainer");

  bookContainer.innerHTML = "";

  /*
        Sort books according to year.

        Newer books come first.
    */

  const recentBooks = [...books]
    .sort(function (a, b) {
      return b.year - a.year;
    })
    .slice(0, 4);

  recentBooks.forEach(function (book) {
    const bookCard = document.createElement("div");

    bookCard.classList.add("book-card");

    /*
            Check whether the book
            is available.
        */

    const availabilityClass = book.status === "available" ? "" : "issued";

    const availabilityText =
      book.status === "available" ? "Available" : "Unavailable";

    bookCard.innerHTML = `

            <div class="book-cover">

                <img
                    src="${book.cover}"
                    alt="${book.title}"
                >

            </div>


            <div class="book-info">

                <h3>
                    ${book.title}
                </h3>

                <p>
                    ${book.author}
                </p>

                <span
                    class="availability ${availabilityClass}"
                >
                    ${availabilityText}
                </span>

            </div>

        `;

    bookContainer.appendChild(bookCard);
  });
}

/* =========================================
   3. DISPLAY LIBRARY STATISTICS
   ========================================= */

function displayStatistics() {
  /*
        Total number of books
    */

  const totalBooks = document.getElementById("totalBooks");

  totalBooks.textContent = books.length;

  /*
        Total number of categories
    */

  const totalCategories = document.getElementById("totalCategories");

  totalCategories.textContent = categories.length;

  /*
        Count only active students.

        Librarians and admins are not
        counted as library members.
    */

  const activeStudents = users.filter(function (user) {
    return user.role === "student" && user.status === "active";
  });

  const totalMembers = document.getElementById("totalMembers");

  totalMembers.textContent = activeStudents.length;

  /*
        Find unique authors.

        Some authors can appear in
        multiple books.
    */

  const uniqueAuthors = [];

  books.forEach(function (book) {
    /*
            Some books have multiple authors
            in a single string.

            For our current dataset,
            we treat the complete author
            field as one author entry.
        */

    if (!uniqueAuthors.includes(book.author)) {
      uniqueAuthors.push(book.author);
    }
  });

  const totalAuthors = document.getElementById("totalAuthors");

  totalAuthors.textContent = uniqueAuthors.length;
}

/* =========================================
   4. VIEW ALL ANNOUNCEMENTS
   ========================================= */

const viewAnnouncementsButton = document.getElementById("viewAnnouncementsBtn");

viewAnnouncementsButton.addEventListener("click", function () {
  /*
            For now we keep the announcement
            section visible in the sidebar.

            Later this button can open a
            dedicated announcements page.
        */

  alert("All library announcements will be available here.");
});

/* =========================================
   5. INITIALIZE HOME PAGE
   ========================================= */

displayAnnouncements();

displayRecentBooks();

displayStatistics();


/* ============================================================
   LIBBRIGADE THEME
============================================================ */

(function () {

  const savedTheme =
    localStorage.getItem(
      "libbrigade-theme"
    );


  if (
    savedTheme === "dark"
  ) {

    document.body.classList.add(
      "dark-theme"
    );

  }


})();
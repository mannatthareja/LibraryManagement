function renderPublicAnnouncements() {
  const container = document.getElementById("publicAnnouncementList");

  if (!container || typeof notifications === "undefined") {
    return;
  }

  const announcements = notifications.filter(function (notification) {
    return notification.type === "announcement";
  });

  if (announcements.length === 0) {
    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "There are no library announcements at the moment.";
    container.appendChild(message);
    return;
  }

  announcements.forEach(function (announcement) {
    const item = document.createElement("article");
    item.className = "announcement-item";

    const title = document.createElement("h3");
    title.textContent = announcement.title;

    const message = document.createElement("p");
    message.textContent = announcement.message;

    const date = document.createElement("time");
    date.className = "announcement-time";
    date.dateTime = announcement.date;
    date.textContent = new Date(`${announcement.date}T00:00:00`).toLocaleDateString(
      "en-IN",
      { day: "numeric", month: "short", year: "numeric" }
    );

    item.append(title, message, date);
    container.appendChild(item);
  });
}

renderPublicAnnouncements();

// Legacy defaults, scoped to the original local student IDs.
export const wishlist = [
  {
    userId: "U001",
    bookIds: ["B006", "B011", "B012"],
  },

  {
    userId: "U002",
    bookIds: ["B005", "B007"],
  },

  {
    userId: "U003",
    bookIds: ["B001", "B010"],
  },

  {
    userId: "U004",
    bookIds: ["B003", "B009"],
  },
];

export const notifications = [
  {
    id: "N001",
    userId: "U001",
    type: "due-date",
    title: "Book Due Soon",
    message: "Your book 'Clean Code' is due on 24 August 2026.",
    date: "2026-08-16",
    read: false,
  },

  {
    id: "N002",
    userId: "U001",
    type: "wishlist",
    title: "Book Available",
    message: "The book 'Deep Learning' is currently unavailable.",
    date: "2026-08-14",
    read: true,
  },

  {
    id: "N003",
    userId: "U002",
    type: "due-date",
    title: "Book Due Soon",
    message: "Your book 'Eloquent JavaScript' is due on 19 August 2026.",
    date: "2026-08-16",
    read: false,
  },

  {
    id: "N004",
    userId: "U003",
    type: "overdue",
    title: "Book Overdue",
    message: "Your book 'Deep Learning' is overdue. Current fine: ₹30.",
    date: "2026-08-16",
    read: false,
  },
];

export const activities = [
  {
    id: "ACT001",
    userId: "U001",
    action: "Borrowed Book",
    bookId: "B001",
    timestamp: "2026-08-10T10:30:00",
    performedBy: "L001",
  },

  {
    id: "ACT002",
    userId: "U002",
    action: "Borrowed Book",
    bookId: "B003",
    timestamp: "2026-08-05T11:15:00",
    performedBy: "L001",
  },

  {
    id: "ACT003",
    userId: "U003",
    action: "Book Marked Overdue",
    bookId: "B006",
    timestamp: "2026-08-11T09:00:00",
    performedBy: "L001",
  },

  {
    id: "ACT004",
    userId: "U001",
    action: "Added to Wishlist",
    bookId: "B006",
    timestamp: "2026-08-14T14:20:00",
    performedBy: "U001",
  },

  {
    id: "ACT005",
    userId: "U002",
    action: "Returned Book",
    bookId: "B004",
    timestamp: "2026-08-10T16:45:00",
    performedBy: "L001",
  },

  {
    id: "ACT006",
    userId: "U004",
    action: "Borrowed Book",
    bookId: "B002",
    timestamp: "2026-08-08T12:10:00",
    performedBy: "L001",
  },
];

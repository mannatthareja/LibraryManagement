# LibBrigade evaluation guide

## Introduction

LibBrigade is a university library portal for students, librarians, and administrators. It lets students find books and track loans, librarians manage circulation, and administrators manage institution-issued accounts. The project solves the problem of keeping account, loan, and catalog information consistent across several library workflows.

### Objectives

- Show trustworthy availability and borrowing information.
- Let students request books and track the outcome.
- Give authorized staff simple tools for inventory, loans, and accounts.
- Demonstrate React fundamentals through working application features.

## Stack and architecture

| Technology | Role in LibBrigade |
|---|---|
| JavaScript and JSX | Render data and implement UI behavior using functional components. |
| React | Updates cards, forms, and dashboards when state changes. |
| Vite | Serves the React app during development, forwards API calls, and builds frontend assets. |
| React Router DOM | Adds single-page navigation, nested layouts, and parameters for book and account details. |
| Tailwind CSS and CSS | Provide responsive utilities while keeping the original branding and styles. |
| Axios | Sends HTTP requests through one client with bearer authentication and error handling. |
| Node.js and Express | Serve JSON APIs and enforce authorization and lending rules. |
| MongoDB and Mongoose | Store and validate accounts, books, loans, and requests. |
| JWT and bcrypt | JWT carries the verified identity and role. bcrypt hashes account passwords. |

The React app starts in `frontend/src/main.jsx`. `App.jsx` defines the public and protected routes. Role layouts share the header and sidebar. Page components keep form and filter state locally. Context provides shared authentication, librarian/admin circulation data, and student wishlist state. API modules call Express through the Axios client.

`backend/server.js` loads local configuration, connects Mongoose, and starts Express. `backend/app.js` registers routes and middleware. Controllers validate inputs, make database queries, and respond with JSON. MongoDB transactions update inventory and circulation records together during approval, issue, and return.

### MongoDB models

| Model | Data and relationships |
|---|---|
| User | Institutional ID, email, profile, status, role, and password hash. A user can have many requests and loans. |
| Book | Bibliographic fields, stock, and cover reference. A book can appear in many transactions and requests. |
| Transaction | References a student and book. Stores issue, due, and return dates, status, and fine. |
| BookRequest | References the student and book, and may reference a staff reviewer and the resulting transaction. |

## Application workflow and role features

1. A visitor opens the landing page and signs in with an institutional account. Express verifies the password hash and the React app verifies the session before opening a role dashboard.
2. An administrator can register students and librarians and maintain their profiles. The registration result displays the server-generated temporary password once in that screen.
3. Administrators and librarians can manage books. A student searches the catalog, opens a direct book URL, saves it to the browser-local wishlist, or submits a request.
4. A request begins as pending. The librarian can reject it without adjusting stock or approve it to create a loan and decrement availability by one. Staff may also issue a book directly to an active student.
5. A return records the return date, calculates the final fine, and restores availability by one. History and dashboard summaries use the resulting API data.
6. Students can view requests, current loans, history, stock alerts, profile, and scripted LibBot help. Librarians can view the request queue, circulation analytics, and transaction-derived activity. Admins see institution-wide account, catalog, and circulation figures.

### Important files

| File | Responsibility |
|---|---|
| `frontend/vite.config.js` | Runs port 5500 and proxies `/api` to Express on port 3000. |
| `frontend/src/api/client.js` | Axios configuration, verified token handling, and errors. |
| `frontend/src/context/AuthContext.jsx` | Session verification, login/logout, and cross-tab synchronization. |
| `frontend/src/pages/student/BookDetails.jsx` | Dynamic book route and details actions. |
| `frontend/src/pages/librarian/LibrarianCirculation.jsx` | Request review, issue, return, and transactions. |
| `frontend/src/pages/admin/AdminAccounts.jsx` | Account lists, edit pages, registration, and temporary password result. |
| `backend/config/db.js` | Opens the configured MongoDB connection. |
| `backend/controllers/loanPolicy.js` | Calculates due dates and fines. |
| `backend/models/` and `backend/routes/` | Define stored fields and map URLs to controllers. |

### API endpoints

| API | Methods and purpose |
|---|---|
| `/api/health` | GET health response. |
| `/api/auth/login`, `/api/auth/me` | POST credentials, GET verified session. |
| `/api/books`, `/api/books/:id` | GET catalog/details. Staff can POST, PATCH, or DELETE books. |
| `/api/transactions`, `/api/transactions/:id` | GET list/details. Students see their own records. |
| `/api/transactions/issue`, `/api/transactions/:id/return` | POST issue or return. The React UI uses staff circulation. |
| `/api/book-requests`, `/api/book-requests/:id/approve`, `/api/book-requests/:id/reject` | GET queue, POST a student request, PATCH a staff decision. |
| `/api/users`, `/api/users/:id` | Admin-only GET account lists by role, POST registration, PATCH profiles, and DELETE accounts. |
| `/api/librarians`, `/api/librarians/:id` | Legacy admin compatibility routes. The React app uses `/api/users`. |

## Start the project

Use the existing environment configuration. The expected local settings include `MONGODB_URI` and `JWT_SECRET`. The database must be reachable, and a replica set or sharded cluster is needed for stock-and-loan transactions. Use Node.js 24 or a compatible version for the installed Vite release.

**PowerShell terminal 1**

```powershell
Set-Location D:\LibraryManagement\backend
npm.cmd ci
npm.cmd start
```

**PowerShell terminal 2**

```powershell
Set-Location D:\LibraryManagement\frontend
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:5500/`. If packages are already installed, skip `npm.cmd ci`. Check the API with `Invoke-RestMethod http://localhost:5500/api/health`. Run `npm.cmd test` in `backend` and `npm.cmd run build` in `frontend` for repeatable checks.

## Five-minute demonstration

| Time | Show |
|---|---|
| 0:00–0:45 | Landing page, sign-in, role redirect, and the admin dashboard. |
| 0:45–1:30 | Protected registration. Toggle the role to demonstrate the conditional Semester field and show validation. For this evaluation, demonstrate validation without submitting a live write. Keep any credentials off-screen. |
| 1:30–2:30 | Student catalog search, book ID in the URL, direct refresh, wishlist persistence, and the My Book Requests screen. |
| 2:30–3:45 | Librarian request queue, transaction history, and the circulation analytics screen. Explain the approval and return rules using the workflow above. |
| 3:45–5:00 | Student borrowing history and admin totals. Explain Context, props, the Axios proxy, and why MongoDB transactions protect inventory. |

## Phase 5 live verification

| Check | Observed result |
|---|---|
| Express health on port 3000 | HTTP 200 with status ok. |
| React and Vite on port 5500 | HTTP 200 for the React shell and HTTP 200 for the API health check through the proxy. |
| Live catalog through Vite | HTTP 200 and a valid catalog response. |
| Filesystem guard | The request for the backend environment file through Vite returned HTTP 403. |
| Direct MongoDB Atlas connection | Ping and a catalog read succeeded. The driver connected to a replica set with a writable primary and logical sessions. |
| Actual transaction support | A catalog read succeeded inside an Atlas transaction using snapshot read concern. The session then aborted the read-only transaction. |
| Approved evaluation database | The name `libbrigade_evaluation` differs from the configured library database. The current Atlas account could not list collections or read the evaluation database, and its effective privileges lack insert and collection creation. Its absence from the authorized database listing does not establish that it is new. |
| Live registration, requests, circulation, and resulting record checks | Deferred at the project owner's request after the read-only isolation preflight. No evaluation database was created and no test writes were sent to Atlas. |

An initial direct probe timed out or reported ReplicaSetNoPrimary. The successful direct probe used the Windows trust store option and IPv4 for that process. The running application was left in place, and no configuration values were changed.

## Known limitations and verification boundary

- Phase 5 closed with live write verification deferred. Live registration, request approval and rejection, issue, return, fine persistence, and stock changes remain unverified against MongoDB. The isolated browser fixtures and the live read-only Atlas transaction cover different parts of the system. A future write test requires a confirmed isolated database and scoped access.
- Wishlist, notification read status, and saved activity are browser-local. Availability Alerts uses the catalog's current stock when refreshed. LibBot uses scripted rules.
- The session API exposes limited profile information. Missing profile values are shown as unavailable. There is no public registration or password reset.
- Librarian direct issue uses a student MongoDB ID. Admin direct issue can populate a selector through its authorized account endpoint.
- Open Library is external and may return partial results or fail. The book form still accepts manual entry.
- The original frontend and backend files are retained. The pre-existing whitespace warning in `backend/models/User.js` is outside Phase 5.

## React syllabus audit · lectures 31–48

Every row below is implemented in the source. The snippets are extracted from the named files.

| Lecture | Concept | Source and line | Actual source excerpt | Why it is used and how to show it | Status |
|---|---|---|---|---|---|
| 31 | React fundamentals | [frontend/src/main.jsx:7](frontend/src/main.jsx#L7) | `createRoot(document.getElementById("root")).render(` | Mounts the application in the HTML shell. Open the portal. | Full |
| 31 | Why React | [frontend/src/pages/student/BrowseBooks.jsx:14](frontend/src/pages/student/BrowseBooks.jsx#L14) | `const [search, setSearch] = useState(query);` | Updates the catalog view from state as a student searches. Type in the catalog search box. | Full |
| 31 | Single-page application | [frontend/src/components/Navbar.jsx:18](frontend/src/components/Navbar.jsx#L18) | `<Link to="/login" className="login-button"> Login </Link>` | Changes screens inside one browser document. Open Login from the landing page. | Full |
| 31 | Vite | [frontend/vite.config.js:6](frontend/vite.config.js#L6) | `plugins: [react(), tailwindcss()],` | Builds JSX and Tailwind and starts the dev server. Run npm.cmd run dev. | Full |
| 31 | Project structure | [frontend/src/main.jsx:3](frontend/src/main.jsx#L3) | `import App from "./App";` | Keeps the entry point, routes, and providers in separate files. Open main.jsx and follow its imports. | Full |
| 31 | JSX fundamentals | [frontend/src/components/student/BookCard.jsx:59](frontend/src/components/student/BookCard.jsx#L59) | `<Link to={"/student/browse/" + book.id} className="text-inherit">{book.title}</Link>` | Inserts a fetched title into markup. Compare two catalog card titles. | Full |
| 32–33 | Functional components | [frontend/src/components/student/BookCard.jsx:53](frontend/src/components/student/BookCard.jsx#L53) | `export function BookCard({ book, ...actions }) {` | Renders a book card from its inputs. Open Browse Books. | Full |
| 32–33 | Component organization | [frontend/src/pages/admin/AdminAccounts.jsx:6](frontend/src/pages/admin/AdminAccounts.jsx#L6) | `import AccountForm, { accountFields } from "../../components/admin/AccountForm";` | Separates account pages from their form. Open Register Account and edit an account. | Full |
| 32–33 | Component reusability | [frontend/src/pages/librarian/LibrarianBooks.jsx:138](frontend/src/pages/librarian/LibrarianBooks.jsx#L138) | `<BookForm initialValues={book} onSubmit={save} mode={book ? "edit" : "add"} busy={action.busy}` | Shares one book form between add/edit and both staff roles. Open Add Book and Edit Book. | Full |
| 34 | Props | [frontend/src/components/admin/AccountForm.jsx:18](frontend/src/components/admin/AccountForm.jsx#L18) | `export default function AccountForm({ initialValues, role, onRoleChange, mode, onSubmit, busy, editableFields, cancelTo }) {` | Receives role, form mode, fields, and a submit handler. Switch the registration role. | Full |
| 34 | Parent-to-child communication | [frontend/src/pages/admin/AdminAccounts.jsx:111](frontend/src/pages/admin/AdminAccounts.jsx#L111) | `<AccountForm initialValues={account} role={role} mode="edit" onSubmit={save} busy={action.busy}` | Provides the selected account to a child form. Open a student edit page and inspect prefilled fields. | Full |
| 35–36 | useState | [frontend/src/pages/student/BrowseBooks.jsx:18](frontend/src/pages/student/BrowseBooks.jsx#L18) | `const [page, setPage] = useState(1);` | Tracks the current catalog page. Click Next. | Full |
| 35–36 | Multiple state variables | [frontend/src/pages/admin/AdminAccounts.jsx:21](frontend/src/pages/admin/AdminAccounts.jsx#L21) | `const [status, setStatus] = useState("");` | Keeps status separate from search, sorting, and pagination. Change account status filter, then sorting. | Full |
| 37 | Event handling | [frontend/src/components/admin/AccountForm.jsx:57](frontend/src/components/admin/AccountForm.jsx#L57) | `onRoleChange(event.target.value);` | Processes a role-selector change. Select Librarian. | Full |
| 37 | Forms | [frontend/src/components/admin/AccountForm.jsx:51](frontend/src/components/admin/AccountForm.jsx#L51) | `return <form className={panelClass + " max-w-4xl"} onSubmit={handleSubmit} noValidate aria-busy={busy} autoComplete="off">` | Validates and submits account data. Submit Register Account. | Full |
| 37 | Controlled components | [frontend/src/components/admin/AccountForm.jsx:66](frontend/src/components/admin/AccountForm.jsx#L66) | `</select> : <input className={fieldClass} name={key} value={values[key]} type={type \|\| "text"}` | Uses React state as the input value. Enter an email and correct it. | Full |
| 38 | Conditional rendering | [frontend/src/components/admin/AccountForm.jsx:23](frontend/src/components/admin/AccountForm.jsx#L23) | `const visible = fields.filter(({ key }) => editableFields.includes(key) && (key !== "semester" \|\| role === "student"));` | Shows Semester only for students. Toggle Student and Librarian. | Full |
| 38 | Lists | [frontend/src/components/student/BookCard.jsx:71](frontend/src/components/student/BookCard.jsx#L71) | `{books.map((book) => <BookCard key={book.id} book={book} {...actionsFor(book)} />)}` | Renders one card for each result. Filter the catalog. | Full |
| 38 | Keys | [frontend/src/pages/admin/AdminAccounts.jsx:69](frontend/src/pages/admin/AdminAccounts.jsx#L69) | `{visible.slice((current - 1) * pageSize, current * pageSize).map((account) => <tr key={account.id}>` | Identifies each account row by its stable ID. Sort the account list. | Full |
| 39–40 | useEffect | [frontend/src/hooks/useLibraryData.js:9](frontend/src/hooks/useLibraryData.js#L9) | `useEffect(() => {` | Starts a read when the resource or refresh version changes. Open the student dashboard. | Full |
| 39–40 | Side effects | [frontend/src/hooks/useLibraryData.js:24](frontend/src/hooks/useLibraryData.js#L24) | `return () => controller.abort();` | Cancels a superseded or unmounted read. Navigate away while a read is pending. | Full |
| 39–40 | Dependency arrays | [frontend/src/pages/student/BookDetails.jsx:25](frontend/src/pages/student/BookDetails.jsx#L25) | `}, [bookId, validId, attempt]);` | Refetches when the selected book or retry changes. Open a second book’s direct URL. | Full |
| 39–40 | API calls | [frontend/src/api/library.js:39](frontend/src/api/library.js#L39) | `const { data } = await client.get("/books/" + encodeURIComponent(bookId), { signal });` | Fetches book details from Express. Inspect the book request in DevTools Network. | Full |
| 41 | React Router | [frontend/src/App.jsx:24](frontend/src/App.jsx#L24) | `<Routes>` | Declares the available screens. Open each role dashboard. | Full |
| 41 | BrowserRouter | [frontend/src/main.jsx:8](frontend/src/main.jsx#L8) | `<BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>,` | Uses browser URLs and history for routing. Use browser Back after opening a catalog title. | Full |
| 41 | Routes | [frontend/src/App.jsx:70](frontend/src/App.jsx#L70) | `<Route path="register" element={<RegisterAccountPage />} />` | Matches the protected registration screen. Open /admin/register. | Full |
| 41 | Navigation | [frontend/src/components/Sidebar.jsx:10](frontend/src/components/Sidebar.jsx#L10) | `<NavLink key={path} to={path} end={end}` | Links to sections and marks the current page. Switch between Books and Transactions. | Full |
| 42 | Route parameters | [frontend/src/pages/student/BookDetails.jsx:8](frontend/src/pages/student/BookDetails.jsx#L8) | `const { bookId } = useParams();` | Reads a MongoDB book ID from the URL. Refresh a valid book-details URL. | Full |
| 42 | Nested routes | [frontend/src/App.jsx:64](frontend/src/App.jsx#L64) | `<Route path="admin" element={<AdminLayout />}>` | Groups admin screens under one role and layout. Open /admin/students and /admin/register. | Full |
| 42 | Layout components | [frontend/src/layouts/DashboardLayout.jsx:33](frontend/src/layouts/DashboardLayout.jsx#L33) | `<main className="min-w-0 p-5 sm:p-8"><Outlet />{footer}</main>` | Keeps the shell around the active child page. Navigate without losing the header or sidebar. | Full |
| 43 | Context API | [frontend/src/context/WishlistContext.jsx:6](frontend/src/context/WishlistContext.jsx#L6) | `const WishlistContext = createContext(null);` | Shares saved books between student pages. Save a book on Browse and open Wishlist. | Full |
| 43 | useContext | [frontend/src/context/AuthContext.jsx:139](frontend/src/context/AuthContext.jsx#L139) | `return useContext(AuthContext);` | Reads the verified session in protected screens. Sign in and view the account name in the dashboard header. | Full |
| 43 | Global state management | [frontend/src/context/AuthContext.jsx:132](frontend/src/context/AuthContext.jsx#L132) | `<AuthContext.Provider value={{ user, token, initializing, sessionError, login, logout }}>` | Keeps session state available across routes. Refresh a protected route, then log out. | Full |
| 44 | Axios | [frontend/src/api/client.js:11](frontend/src/api/client.js#L11) | `const client = axios.create({` | Centralizes API defaults and authorization. Inspect a legitimate request in DevTools Network without showing headers. | Full |
| 44 | API integration | [frontend/src/api/accounts.js:17](frontend/src/api/accounts.js#L17) | `const { data } = await client.post("/users", { ...values, role });` | Creates an account using the existing Express endpoint. Register a fictional account on the isolated database. | Full |
| 44 | Loading states | [frontend/src/components/student/StudentUI.jsx:29](frontend/src/components/student/StudentUI.jsx#L29) | `{resource.loading && <Loading>Loading {label}…</Loading>}` | Shows progress while a read is pending. Throttle a catalog read. | Full |
| 44 | Error states | [frontend/src/components/student/StudentUI.jsx:31](frontend/src/components/student/StudentUI.jsx#L31) | `<ErrorMessage message={resource.error} />` | Shows the API failure with a retry option. Use an isolated failing read and retry. | Full |
| 45 | Tailwind CSS | [frontend/src/index.css:4](frontend/src/index.css#L4) | `@import "tailwindcss/utilities.css";` | Applies utility classes alongside existing styles. Inspect the catalog grid classes. | Full |
| 45 | Responsive layouts | [frontend/src/components/student/BookCard.jsx:70](frontend/src/components/student/BookCard.jsx#L70) | `return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">` | Adapts the book grid to available width. Resize Browse Books between phone and desktop widths. | Full |
| 46 | Authentication UI | [frontend/src/pages/LoginPage.jsx:78](frontend/src/pages/LoginPage.jsx#L78) | `type={showPassword ? "text" : "password"}` | Toggles password visibility within the login form. Toggle Show password. | Full |
| 46 | Login | [frontend/src/context/AuthContext.jsx:110](frontend/src/context/AuthContext.jsx#L110) | `const { data } = await client.post("/auth/login", { institutionalId, password });` | Uses the real sign-in endpoint and verifies the session. Sign in and observe the role landing page. | Full |
| 46 | Registration | [frontend/src/pages/admin/AdminAccounts.jsx:153](frontend/src/pages/admin/AdminAccounts.jsx#L153) | `const created = await registerAccount(role, values);` | Creates a student or librarian through the admin API. Register an isolated student. | Full |
| 46 | Validation | [frontend/src/components/admin/AccountForm.jsx:42](frontend/src/components/admin/AccountForm.jsx#L42) | `else if (key === "semester" && !/^[1-8]$/.test(value)) nextErrors[key] = "Semester must be a whole number from 1 to 8.";` | Validates semester before submitting. Enter semester 9. | Full |
| 47–48 | React project development | [frontend/src/App.jsx:46](frontend/src/App.jsx#L46) | `<Route path="librarian" element={<LibrarianLayout />}>` | Puts multiple connected workflows into a role-based SPA. Move between a request queue and transaction history. | Full |
| 47–48 | Development best practices | [frontend/src/components/librarian/LibrarianUI.jsx:13](frontend/src/components/librarian/LibrarianUI.jsx#L13) | `if (lock.current) return false;` | Prevents repeated submissions while a mutation is in flight. Observe the disabled confirmation control during an isolated write. | Full |

## Phase 7 reading recommendations

The student dashboard uses a weighted content-based heuristic. It compares catalog categories and authors with the student's choices and existing activity. It does not train a model or call an AI service.

- **Explicit preferences** come from categories the student picks. The first student login in a browser opens an onboarding dialog after the catalog loads. The dialog uses categories from the full catalog and merges spelling variants caused by differences in case or whitespace.
- **Implicit preferences** come from borrowing history, the wishlist, and approved or pending requests. Librarian and admin dashboards do not use the interest provider.
- **Persistence** uses an account-specific browser storage key based on the authenticated student ID. Skip is remembered. Edit Interests is available on the dashboard and profile. The modal begins with the saved choices. Cancel preserves them, while Save Changes can replace or clear them.

### Scoring and ranking

| Signal | Points |
|---|---:|
| Matching explicitly selected category | 10 |
| Matching category or author from borrowing history | 5 |
| Matching category or author from the wishlist | 4 |
| Matching category or author from an approved request | 3 |
| Matching category or author from a pending request | 2 |

The score adds the explicit match bonus and the weights of distinct matching activity books. When the same book appears in several sources, its strongest signal counts once. Matching both its category and author does not double its contribution. For example, a category match plus an author match from one previously borrowed title scores 15.

Explicit category matches rank first even when a different category scores higher from activity. Within each tier, available copies come first, then score. Ties use catalog popularity, rating, normalized title, and ID. At most six results are shown. Current loans and pending requests are excluded. An approved request is excluded until its linked loan is known to be returned.

### Cold start and limits

- With interests and no history, recommend matching catalog titles. With no interests, use matching activity when available.
- With neither signal, show General recommendations using available books. If none of the selected interests has an eligible match, explain this and show the separately labeled general fallback.
- A catalog with no usable records can yield no recommendations. Missing categories or authors do not generate a match. If a loan or request read fails before any data arrives, the panel offers a retry so it can apply the exclusions correctly.
- Preferences stay in that browser and on that origin. Server activity changes appear when the existing resources refresh. There is no live synchronization of circulation activity.

### Source files and React concepts

| Source | What to demonstrate |
|---|---|
| [StudentLayout.jsx:38](frontend/src/layouts/StudentLayout.jsx#L38) | The student-only provider wraps nested pages inside the account-keyed layout. |
| [InterestContext.jsx:17](frontend/src/context/InterestContext.jsx#L17) | Context and state share preferences. The storage effect synchronizes preference changes from another tab. |
| [InterestDialog.jsx:13](frontend/src/components/student/InterestDialog.jsx#L13) | Functional components, a controlled checkbox list, a local draft, events, and conditional labels. The native dialog handles keyboard modality. |
| [recommendations.js:30](frontend/src/pages/student/recommendations.js#L30) | A pure JavaScript function takes catalog and activity inputs and returns deterministic recommendations. |
| [RecommendedBooks.jsx:25](frontend/src/components/student/RecommendedBooks.jsx#L25) | Derived rendering updates when source state changes. Cards use stable IDs, reasons passed through props, and existing Details links. |
| [StudentAccountPages.jsx:34](frontend/src/pages/student/StudentAccountPages.jsx#L34) | The profile opens the same editor as the dashboard. |

### Verification

- Vite production build passed. All 81 existing backend tests and five recommendation unit tests passed. Run the latter with `node --test frontend/test/recommendations.test.js` from the repository root.
- Edge browser fixtures verified student-only onboarding, multi-select, skip, save, cancel, clearing interests, account switching, persistence across reload and sign-in, category matching beyond the first API page, Details links, wishlist and request-driven updates, fallback and error states, and modal scrolling at desktop, tablet, and phone widths. Keyboard Space and Escape were exercised.
- No live database records were written. Browser checks used fictional data on a separate local development server.

### Expected viva questions

**Why do explicit interests rank first?** A current choice is a clearer statement of intent than a previous loan. A separate ranking tier preserves that priority even when several old activities produce a larger score.

**Why deduplicate activity by book?** Borrowing and wishlisting the same title should not count as two independent preferences. The strongest applicable weight is used.

**How does the app recommend books to a new student?** A chosen catalog category is enough to personalize the result. Without a usable signal, it shows a separately labeled list of available books.

**Why use Context and localStorage together?** Context updates the current React screens immediately. Browser storage remembers preferences after refresh or logout. The student ID separates preferences on a shared browser.

**Is this machine learning?** The scores, weights, and sort rules are fixed JavaScript logic. There is no model training or external recommendation service.

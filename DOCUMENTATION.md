# LibraryMS — Documentation

This guide explains the **Library Management System** in plain terms: what it is for, how people use it, and the main rules. Setup commands and install steps are in [README.md](./README.md).

A **shorter technical reference** (for developers) is at the [end of this file](#appendix-technical-reference).

---

## What is this system?

**LibraryMS** is a small web application for a library. Members can browse books, request to borrow them, and track their loans. **Administrators** manage the catalog, approve or reject requests, and confirm when books are returned.

Everything runs in a **browser** (the front part) and talks to a **server** that stores data in a **database** (MongoDB). You sign in with an email and password; the system remembers you until you log out.

---

## Who uses it?

| Role | In short |
|------|----------|
| **Member** | Browses the catalog, requests borrows, returns books (requests return), sees due dates and any late fees. |
| **Administrator** | Adds, edits, and removes books; approves or rejects borrow and return requests; sees overview stats and how stock is spread across genres. |

The same app shows different menu items: members see **Browse** and **My books**; admins also see an **Admin** area.

---

## Main areas of the app

- **Browse (books)** — Search and filter by genre, see how many copies are on the shelf, and place a **borrow request** if a copy is available. Loan rules (how long you can keep a book, what overdue fees are) are shown on the screen.
- **My books** — See requests waiting for staff, books you currently have, returns waiting to be confirmed, and your past history. You can start a **return** for a book you have on loan.
- **Admin dashboard** — Summary numbers, tables for pending borrows, books out on loan, returns to confirm, and tools to add or remove books. There is also a **Books by genre** view: how many titles and how many copies are **in the store** (on the shelf) in each genre, with bars to compare at a glance.
- **Login / Register** — Create an account or sign in. New accounts are usually **members**; an admin account is created when you **seed** the database (see README).

---

## The borrowing story (step by step)

1. You find a book and click to **borrow** if there is at least one copy **in the store**. That creates a **request**; the book is not yet taken off the shelf for you until staff approve.
2. An **admin** either **approves** (you are now on loan) or **rejects** the request. On approval, one copy is counted as with you, and a **due date** is set (by default, a fixed number of days from approval).
3. While the book is with you, it appears under your active loans. You can see how long you have left and whether you are **overdue** (past the due date).
4. When you are ready, you **return** the book. That starts a **return request**; the copy is still considered out until an admin **confirms** the return. Then it goes back **in the store** for others.
5. If you return after the due date, the system can show a **late fee** based on how many days late (configurable; see README / environment settings).

You do not need to know internal “status” names; the interface labels them in everyday language (pending, on loan, return pending, history, etc.).

---

## Rules that matter in everyday language

- **You cannot borrow** if there is no copy available on the shelf, or if you already have an open process for the same book, or if you are over the **limit of active items** (e.g. too many open requests, loans, or return confirmations at once — the app will tell you).
- **Fines** apply after the due time, counted by day (or part of a day), using the rate the system is configured with.
- **Removing a book** from the catalog is only possible when no copy is still **out on loan** or **waiting for return confirmation**. Pending requests for that book may be cleared if the book is removed when allowed.
- The library tracks **how many copies** of each title exist, and **how many are on the shelf** vs out with members.

These rules exist so the catalog, shelf counts, and loans stay consistent for everyone.

---

## Words you might see

| Term | Meaning here |
|------|----------------|
| **Catalog** | All book records (titles, authors, genres, how many copies). |
| **On the shelf / in the store** | Copies available to borrow (not out on loan). |
| **Borrow request** | You asked to borrow; staff have not said yes or no yet. |
| **On loan** | Staff approved; you have the book until you return it (and staff confirm). |
| **Return pending** | You said you returned it; staff still need to confirm so the copy goes back on the shelf. |
| **Overdue** | The due date has passed and the book is not yet fully returned in the system. |
| **Genre** | Category of a book, used for filtering and for admin “by genre” statistics. |

---

## What the system “remembers” (conceptual)

- **People** — Name, email, role (member or admin). Passwords are not stored in plain form.
- **Books** — Title, author, genre, how many copies exist, how many are on the shelf, and optional details like description or cover.
- **Loans / requests** — Links a person to a book with dates: when something was asked for, when it was due, when it was returned, and the current step (request, on loan, return, finished, or rejected).

That is all the system needs to run the flows described above.

---

## First-time tips

- Use the **search** and **genre** filter on the browse page to find books.
- If something fails, a **toast** message at the top usually explains why (limit reached, nothing on shelf, etc.).
- If you are locked out, try **logging in again**; your session is tied to login.

---

## Appendix: technical reference

The following is for people who will **run, extend, or review the code**. It stays compact; use the source tree and README for commands.

### Stack (high level)

- **Backend:** Node.js, Express, MongoDB with Mongoose; passwords hashed; sign-in uses signed tokens (JWT) sent on each request after login.
- **Frontend:** React, Vite, client routing, styled with Tailwind. The browser keeps your session in storage until logout.

### Project shape

- **`server/`** — API, database models (User, Book, borrow records), rules for loan length and fines, and URL routes for auth, books, and borrows.
- **`client/`** — Pages (browse, my books, admin, login, register), shared pieces (navbar, book cards, modals), and one place that attaches your token to API calls.

The server and client are separate: the client calls the server over HTTP. Local development often runs both at once (see root `package.json`).

### Authentication (technical)

After login, the app stores a token and user info and sends the token on protected requests. Admin-only actions check the **admin** role. If the server rejects a request (e.g. expired session), the app usually sends you back to login.

### Notable business logic (pointers)

- Default **loan length** and **per-day overdue rate** are configurable via server environment (see README).
- **By-genre** admin stats include title counts, total copies, and **copies in the store** (sum of available copies per genre); bar length in the UI reflects shelf stock.

### API and file mapping (detail)

A full list of **HTTP methods and paths** (auth, books, borrows, health check) and which **source files** implement them was previously maintained here. For the exact and current list, use:

- `server/routes/auth.js`, `server/routes/books.js`, `server/routes/borrows.js`, and `server/index.js` (health and root), or
- Search the client for `api/` calls to see which page calls which endpoint.

### Environment

- **Server** needs at least a database URL and secrets for tokens (see README and `server/.env` example).
- **Client** can set the API base URL if the server is not on the default host/port.

---

*End of document.*

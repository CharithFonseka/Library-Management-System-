# Library Management System

Full-stack library app: **Node.js + Express + MongoDB (Mongoose)** API and **React (Vite) + Tailwind CSS** client.

**User guide and rules (plus a short dev appendix):** see **[DOCUMENTATION.md](./DOCUMENTATION.md)**.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- A [MongoDB](https://www.mongodb.com/) connection string (local or Atlas)

## Setup

1. **Backend**

   ```bash
   cd server
   npm install
   ```

   Copy `server/.env` and set `MONGO_URI` to your database (replace the placeholder `mongodb+srv://<user>:<pass>@...`).

2. **Seed the database (optional)**

   ```bash
   npm run seed
   ```

   This clears `users`, `books`, and `borrows`, then inserts an admin, two users, and 10 sample books. **Credentials are printed in the terminal** (see [Seed logins](#seed-logins) below).

3. **Start the API**

   ```bash
   npm run dev
   ```

   Server: `http://localhost:5000` (or `PORT` in `.env`).

4. **Frontend**

   ```bash
   cd ../client
   npm install
   npm run dev
   ```

   Open `http://localhost:5173`.

### Work in the browser (local “web”)

You need **two things running at once**: the API and the React app.

**Option A — one command (from the `library-system` folder):**

```bash
cd library-system
npm install
npm run dev
```

This starts the **server** on **http://localhost:5000** and the **site** on **http://localhost:5173**. Open **http://localhost:5173** in Chrome or Edge — that is the app in the browser.

**Option B — two terminals**

- Terminal 1: `cd server` → `npm run dev`
- Terminal 2: `cd client` → `npm run dev`  
  Then open **http://localhost:5173**.

**Check the API:** **http://localhost:5000** (status page) or **http://localhost:5000/api/health** (JSON).

**Log in** after a successful `npm run seed` (e.g. `user@library.com` / `user123`, or `admin@library.com` / `admin123`).

**Optional** — set `client/.env` with `VITE_API_URL=http://localhost:5000` (see `client/.env.example`) if you change the API port.

## Environment (`server/.env`)

| Variable         | Description                          |
| ---------------- | ------------------------------------ |
| `PORT`           | API port (default `5000`)            |
| `MONGO_URI`      | MongoDB connection string            |
| `JWT_SECRET`     | Secret for signing JWTs              |
| `JWT_EXPIRES_IN` | e.g. `7d`                            |
| `NODE_ENV`       | e.g. `development`                   |

CORS is allowed for `http://localhost:5173`.

## Seed logins (after `npm run seed`)

| Role  | Email             | Password  |
| ----- | ----------------- | --------- |
| Admin | `admin@library.com` | `admin123` |
| User  | `user@library.com`  | `user123`  |
| User  | `sara@library.com`  | `sara123`  |

## User vs admin capabilities

### Regular user (`user`)

- Register, log in, and log out; session uses `lms_token` and `lms_user` in `localStorage`.
- **Books:** Search by title/author, filter by genre, paginate; **Borrow** if copies are available.
- **Rules:** Up to **5** active borrows; cannot borrow the same book again until it is returned; loan period **14 days** from borrow time.
- **My books:** See active loans (overdue / due soon), return books, and view return history.
- **Cannot** access the admin dashboard (redirected to `/books`).

### Admin (`admin`)

- **Books page:** Sees **Delete** on each card (not Borrow); cannot delete a book that still has active borrows.
- **Admin dashboard:** Stats (total books, users with role `user`, active borrows, returned today), full book list with **Add** / **Edit** / **Delete**, and a **Currently borrowed** table (overdue rows highlighted).
- **Cannot** use **My books** as a user would (redirected to `/admin`).

## API overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Books:** `GET /api/books`, `GET /api/books/:id` (authenticated); `POST/PUT/DELETE` books (admin)
- **Borrows:** `POST /api/borrows/borrow`, `POST /api/borrows/return/:borrowId`, `GET /api/borrows/mine` (authenticated); `GET /api/borrows/all`, `GET /api/borrows/stats` (admin)

## Build client for production

```bash
cd client
npm run build
```

Output: `client/dist/`.

## Scripts reference

| Location | Command      | Purpose              |
| -------- | ------------ | -------------------- |
| `server` | `npm run dev`  | API with nodemon     |
| `server` | `npm start`    | API (node)           |
| `server` | `npm run seed` | Seed database        |
| `client` | `npm run dev`  | Vite dev server      |
| `client` | `npm run build` | Production build     |

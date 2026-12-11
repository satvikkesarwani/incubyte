# STAGEPASS — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red-Green-Refactor)**, clean SOLID architecture, persistent SQLite storage, and a progressive multi-screen React + Tailwind CSS experience featuring a BookMyShow-inspired 3D-perspective stadium seat map.

---

## Tech Stack

### Backend (`backend/`)
- **Runtime & Framework:** Node.js, TypeScript, Express
- **Database:** SQLite (`better-sqlite3` with WAL mode and foreign key constraints)
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs` password hashing, Role-Based Access Control (`user` / `admin`)
- **Validation:** `zod`
- **Testing:** Vitest & Supertest (with `@vitest/coverage-v8`)

### Frontend (`frontend/`)
- **Framework & Tooling:** React 19, TypeScript, Vite, React Router DOM
- **Styling:** HTML5, CSS3, Tailwind CSS v4, Lucide React icons
- **UX Highlights:**
  - Animated Landing page (`/`) → 3-Step Preference Quiz (`/onboarding`) → Personalized Discovery Hub (`/discover`) with Bookmarks & Top 6 Recommendations
  - Full Search & Multi-Filter Catalog (`/events`) with URL-synced state & search-signal learning
  - Interactive 3D-Perspective Stadium Seat Map (`/events/:id/book`) with Auto-Pick adjacent seats, zoom controls, leave-booking guard, and concurrent seat-drop recovery
  - Persistent Frosted Glassmorphic Confirmation Modal over the live seat map (reminder checkbox + Save Preferences + `.ics` Calendar download + HTML Ticket Pass download without closing modal)
  - Dedicated My Bookings wallet (`/bookings`) and Role-Guarded Admin Console (`/admin`)

---

## Local Setup & Run Instructions

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The API server starts on `http://localhost:4000` (health check at `GET /api/health`).

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The SPA runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

### 3. Running Tests & Coverage
```bash
# Backend unit & integration suite
cd backend
npm test
npm run test:coverage

# Frontend unit, component & page suite
cd ../frontend
npm test
npm run test:coverage
```

### 4. Production Build Check
```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`, optional `role`)
- `POST /api/auth/login` — Authenticate and receive a JWT

### Events (JWT Protected)
- `GET /api/events` — List all upcoming events
- `GET /api/events/search` — Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `GET /api/events/:id` — Retrieve single event details
- `POST /api/events` — Create an event (**Admin only**)
- `PUT /api/events/:id` — Update an event (**Admin only**)
- `DELETE /api/events/:id` — Delete an event (**Admin only**)
- `POST /api/events/:id/add-seats` — Add seats to an event (**Admin only**)

### Bookings (JWT Protected)
- `POST /api/events/:id/book` — Book tickets (`{ "tickets": 2 }`)
- `GET /api/bookings/me` — View logged-in user's bookings (with embedded event summary)
- `POST /api/bookings/:id/cancel` — Cancel a booking (owner only, before event start)

---

## Test Report Summary

Latest `npm run test:coverage` runs (see [TEST_REPORT.md](TEST_REPORT.md) for full verbose output):
- **Backend (`backend/`):** **8 test files, 45/45 tests passed** — **97.46%** statements/lines, **88.44%** branches, **100%** functions.
- **Frontend (`frontend/`):** **6 test files, 30/30 tests passed** — **98.42%** lines, **96.95%** statements, **96.44%** functions, **90.31%** branches.
- **Frontend E2E Browser Verification:** All 9 user & admin flows verified live in Chrome (`Landing`, `Onboarding`, `Register`, `Admin Create/+Seats`, `Discover + Bookmarks`, `Search Filters`, `3D Stadium Seat Map`, `Glassmorphic Confirmation Modal + Ticket Download`, and `My Bookings + Cancellation`) with 0 runtime errors and 0 failed API requests.

---

## Screenshots

### 1. Landing Page (`/`)
![Landing Page](docs/screenshots/01-landing.png)

### 2. 3-Step Onboarding Quiz (`/onboarding`)
![Onboarding Quiz](docs/screenshots/02-onboarding.png)

### 3. Discovery Hub — Bookmarks & Top 6 (`/discover`)
![Discovery Hub](docs/screenshots/03-discover.png)

### 4. Search & Filter Catalog (`/events`)
![Search Catalog](docs/screenshots/04-search-catalog.png)

### 5. 3D Stadium Seat Map (`/events/:id/book`)
![Stadium Seat Map](docs/screenshots/05-seat-map.png)

### 6. Glassmorphic Booking Confirmation Over Live Seat Map
![Booking Confirmation Modal](docs/screenshots/06-confirmation-modal.png)

### 7. My Bookings Wallet (`/bookings`)
![My Bookings](docs/screenshots/07-my-bookings.png)

### 8. Admin Operations Console (`/admin`)
![Admin Console](docs/screenshots/08-admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used inside the IDE for requirement breakdown, TDD test authoring, full-stack TypeScript implementation, UI prototyping & visual mockups, live browser E2E verification, and Git co-authored commit workflows.

### How I Used AI
- **Requirement Analysis & SOLID Architecture:** Used Antigravity to analyze the assessment PDF line by line and structure a clean layered backend (`repositories/`, `services/`, `controllers/`, `middlewares/`, `errors/`).
- **Test-Driven Development (Red-Green-Refactor):** Directed the AI to write failing unit and integration tests first (`Red`), confirm failures, implement the business logic (`Green`), and extract shared helpers (`Refactor`) before moving to the next feature.
- **UX Design & Visual Prototyping:** Iterated with AI on a progressive, multi-screen user journey inspired by BookMyShow and CrewArcade — generating visual mockups of all 8 screens before writing React code, refining corner framing and the frosted glassmorphic confirmation modal over the live seat map.
- **Live Verification & Polish:** Used AI-driven browser automation to exercise every user and admin route end-to-end against the live SQLite backend, capture screenshots, and catch subtle polish issues (missing `/favicon.svg`, telemetry positioning, and form label associations).

### Reflection on Workflow Impact
- Visualizing every page before coding prevented generic single-page UI clutter and ensured every edge case (unsaved seat leave guard, concurrent seat drops, persistent confirmation modal, per-user isolation) was designed intentionally upfront.
- Enforcing strict Red-Green-Refactor commits kept AI-generated backend code tightly verified against business rules at every step.

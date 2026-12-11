# STAGEPASS — Full-Stack Event Ticket Booking System (TDD Kata)

**STAGEPASS** is a full-stack **Event Ticket Booking System** engineered using strict **Test-Driven Development (Red–Green–Refactor)**, **SOLID** layered architecture, persistent **SQLite** storage, and a progressive multi-screen **React + Tailwind CSS** interface featuring a BookMyShow-inspired **3D-perspective stadium seat map** and **frosted glassmorphic booking confirmation**.

---

## Table of Contents
1. [Tech Stack](#tech-stack)
2. [Architecture & SOLID Design](#architecture--solid-design)
3. [Project Structure](#project-structure)
4. [Database Schema & Business Rules](#database-schema--business-rules)
5. [RESTful API Reference](#restful-api-reference)
6. [Frontend User Journey & Edge-Case Safeguards](#frontend-user-journey--edge-case-safeguards)
7. [Local Setup & Run Instructions](#local-setup--run-instructions)
8. [Testing, Coverage & TDD Workflow](#testing-coverage--tdd-workflow)
9. [Application Screenshots](#application-screenshots)
10. [My AI Usage](#my-ai-usage)

---

## Tech Stack

### Backend (`backend/`)
| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime & Language** | Node.js v22, TypeScript (Strict) | Type-safe REST API |
| **Web Framework** | Express v4 | Routing, JSON parsing, error middleware |
| **Database** | SQLite (`better-sqlite3`, WAL mode) | Persistent relational storage with foreign keys |
| **Authentication** | `jsonwebtoken` (JWT), `bcryptjs` | Stateless Bearer token auth & salted password hashing |
| **Validation** | `zod` | Schema validation for auth, events, filters, bookings |
| **Testing & Coverage** | Vitest, Supertest, `@vitest/coverage-v8` | Unit + integration test suites |

### Frontend (`frontend/`)
| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI & Routing** | React 19, TypeScript, Vite, React Router v7 | Multi-screen SPA with protected & admin routes |
| **Styling & Icons** | HTML5, CSS3, Tailwind CSS v4, Lucide React | Obsidian (`#08080A`) & Electric Lime (`#D4FF33`) design |
| **Testing & Coverage** | Vitest, jsdom, React Testing Library | Unit, component, and page integration tests |

---

## Architecture & SOLID Design

The backend enforces strict separation of concerns across four layers:

```text
HTTP Request
   │
   ▼
Routes & Middlewares  ──► authMiddleware (JWT) ──► adminMiddleware (RBAC)
   │
   ▼
Controllers           ──► Zod input validation + HTTP status mapping
   │
   ▼
Services              ──► Core business rules (unique codes, seat checks, past-event locks)
   │
   ▼
Repositories (DIP)    ──► IUserRepository / IEventRepository / IBookingRepository
   │
   ▼
SQLite Database       ──► File-backed SQLite with WAL + Foreign Keys
```

### How SOLID Principles Are Applied
- **Single Responsibility (SRP):** Persistence (`repositories/`), domain rules (`services/`), HTTP transport (`controllers/`), and cross-cutting concerns (`middlewares/`, `errors/`) live in dedicated modules.
- **Open/Closed & Dependency Inversion (OCP / DIP):** Services (`AuthService`, `EventService`, `BookingService`) depend on TypeScript interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`) rather than concrete SQLite classes, enabling fast isolated unit tests with mocks and easy storage swapping.
- **Interface Segregation (ISP):** Focused repository contracts per aggregate instead of one monolithic data-access interface.
- **DRY & Typed Errors:** Shared `parseIdParam` utility (`backend/src/utils/parseId.ts`) and typed HTTP `AppError` subclasses (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) handled uniformly by `errorMiddleware`.

---

## Project Structure

```text
incubyte/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts          # File-backed SQLite connection, WAL, schema init
│   │   │   └── env.ts               # Environment configuration loader
│   │   ├── controllers/             # AuthController, EventController, BookingController
│   │   ├── errors/AppError.ts       # Typed HTTP exception hierarchy (400–409)
│   │   ├── middlewares/             # authMiddleware, adminMiddleware, errorMiddleware
│   │   ├── repositories/
│   │   │   ├── interfaces/          # IUserRepository, IEventRepository, IBookingRepository
│   │   │   └── *.ts                 # SQLite repository implementations
│   │   ├── routes/                  # authRoutes, eventRoutes, bookingRoutes
│   │   ├── services/                # AuthService, EventService, BookingService
│   │   ├── types/                   # Domain models & Express Request.user augmentation
│   │   ├── utils/parseId.ts         # Shared route ID parser & validator
│   │   ├── app.ts                   # Express composition root
│   │   └── server.ts                # HTTP server entry point
│   └── tests/
│       ├── unit/                    # AuthService, EventService, BookingService, Middlewares/Utils
│       └── integration/             # Real SQLite-backed Supertest API tests
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/                     # Typed fetch client, auth, events, bookings modules
│   │   ├── components/              # ArchitecturalShell, Navbar, EventCard, CustomSelect, RouteGuards
│   │   ├── context/                 # AuthContext (JWT + 401 handler), ToastContext
│   │   ├── pages/                   # Landing, Auth, Onboarding, Discover, Events, SeatBooking, MyBookings, Admin
│   │   ├── types/index.ts           # Frontend domain & preference interfaces
│   │   ├── utils/                   # recommendations, storage (per-user), ticketPass (.html & .ics)
│   │   └── App.tsx                  # SPA route configuration
│   └── tests/                       # Unit, component, and page integration suites
├── docs/screenshots/                # Live E2E application screenshots (01–08)
├── prompts/transcript.jsonl         # Unedited raw AI session chat history
├── TEST_REPORT.md                   # Detailed backend & frontend coverage output
└── README.md
```

---

## Database Schema & Business Rules

### Persistent SQLite Tables (`backend/src/config/database.ts`)
- **`users`**: `id`, `name`, `email (UNIQUE)`, `password_hash`, `role ('user' | 'admin')`, `created_at`
- **`events`**: `id`, `event_code (UNIQUE)`, `name`, `venue`, `category`, `date_time`, `ticket_price (>= 0)`, `seats_available (>= 0)`, `created_at`, `updated_at`
- **`bookings`**: `id`, `user_id (FK -> users.id)`, `event_id (FK -> events.id)`, `tickets (>= 1)`, `total_price (>= 0)`, `booked_at`, `status ('confirmed' | 'cancelled')`

> An in-memory database is never used; both development and integration tests connect to file-backed SQLite databases with `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`.

### Enforced Business Rules
1. **Unique Event Code:** Creating or updating an event with an existing `eventCode` is rejected with `409 Conflict` and a clear error message.
2. **Ticket Count Validation:** Requested `tickets` must be a whole integer `>= 1` and `<= seatsAvailable`. Invalid counts return `400 Bad Request` and leave `seatsAvailable` unchanged.
3. **No Past Events:** Events whose `dateTime` has already passed cannot be booked (`400 Bad Request`).
4. **Immutable Booking Pricing Snapshot:** Each booking records `userId`, `eventId`, `tickets`, `totalPrice` (`ticketPrice * tickets` at booking time), `bookedAt`, and `status` (`confirmed` or `cancelled`).
5. **Cancellation Rules:** Only the user who created a booking may cancel it (`403 Forbidden` otherwise), only before the event starts (`400 Bad Request` after start), and never twice (`400 Bad Request` if already cancelled). Cancelling marks `status = 'cancelled'` and atomically restores `tickets` to `seatsAvailable`.

---

## RESTful API Reference

### Authentication
| Method | Endpoint | Access | Request Body | Success |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | `200 { "status": "ok" }` |
| `POST` | `/api/auth/register` | Public | `{ "name", "email", "password", "role?" }` | `201 { token, user }` |
| `POST` | `/api/auth/login` | Public | `{ "email", "password" }` | `200 { token, user }` |

### Events (JWT Bearer Required)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | User / Admin | List all upcoming events (`dateTime >= now`) |
| `GET` | `/api/events/search` | User / Admin | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | User / Admin | Fetch single event details (`404` if missing) |
| `POST` | `/api/events` | **Admin only** | Create a new event (`409` on duplicate `eventCode`) |
| `PUT` | `/api/events/:id` | **Admin only** | Update event fields (`409` on duplicate `eventCode`) |
| `DELETE` | `/api/events/:id` | **Admin only** | Delete an event |
| `POST` | `/api/events/:id/add-seats` | **Admin only** | Increment `seatsAvailable` by `{ "seats": 50 }` |

### Bookings (JWT Bearer Required)
| Method | Endpoint | Access | Request / Behavior |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | User / Admin | Body `{ "tickets": 2 }` → creates booking (`201`) & decrements seats |
| `GET` | `/api/bookings/me` | User / Admin | Returns logged-in user's bookings with embedded `event` summary |
| `POST` | `/api/bookings/:id/cancel` | Owner only | Cancels booking (`200`) & returns seats to `seatsAvailable` |

---

## Frontend User Journey & Edge-Case Safeguards

Instead of cramming every feature onto a single crowded page, the React SPA guides users through focused, purposeful screens:

1. **Landing (`/`):** Architectural dark obsidian hero, floating pass preview, and **"Find Events Near You →"** CTA.
2. **3-Step Onboarding (`/onboarding`):** Captures category vibes (`Concert`, `Conference`, `Sports`, `Theatre`), preferred venue/timing, and comfort budget. Skippable anytime; unauthenticated selections persist in `sessionStorage` and automatically attach to the user upon registration/login.
3. **Personalized Discovery Hub (`/discover`):**
   - **Bookmarked Events Strip** (conditionally rendered when `>= 1` bookmark exists) for instant re-access.
   - **Top 6 Recommended Events** scored dynamically from onboarding preferences, budget tier, venue keywords, recent search history, urgency (`Filling fast`), and availability (`Sold out` penalized).
4. **Search & Multi-Filter Catalog (`/events`):** Left filter rail with custom glassmorphic dropdowns (`CustomSelect`), dark-mode date pickers, price bounds validation, URL-synced query parameters (Browser Back preserves filters), removable filter chips, and sorting (`Soonest`, `Price ↑/↓`, `Most Seats`).
5. **3D Stadium Seat Map (`/events/:id/book`):**
   - Curved 3D-perspective stage (`MAIN STAGE — EYES THIS WAY`), deterministic row/seat grid mapped cleanly to live `seatsAvailable`, **Auto-Pick N Adjacent Seats** stepper, zoom controls (`− / 100% / +`), and live right-side Order Summary.
   - **Leave Guard:** Prompts confirmation if the user attempts to leave with unselected/unconfirmed seats (`beforeunload` + Navbar intercept).
   - **Concurrent Seat-Drop Recovery:** If another user books seats first and the API returns `400`, refreshes live seats inline without losing page context.
6. **Persistent Glassmorphic Confirmation Modal:** Floats directly above the live seat map (backdrop-locked), offering a reminder toggle + **Save Preferences** button, optional `.ics` calendar export, **Download Ticket** (self-contained HTML pass, keeping the modal open), and **Return to Home Page**.
7. **My Bookings (`/bookings`):** Accessible from the Navbar; separates `Upcoming` vs. `Past & Cancelled` passes, supports ticket re-download, and gates cancellation behind a confirmation modal (disabled once cancelled or past start time).
8. **Admin Console (`/admin`):** Role-guarded (`AdminRoute`, returning `403` to non-admins) with KPIs, Create/Edit event modal, `+ Seats` modal, and Delete confirmation.

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** `>= 18` (tested on `v22.23.2`)
- **npm** `>= 9`

### 1. Start the Backend Server
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
Backend runs at **`http://localhost:4000`** (health check: `GET http://localhost:4000/api/health`).

#### Backend Environment Variables (`backend/.env`)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `4000` | Express server port |
| `JWT_SECRET` | `change-me-in-production` | Secret used to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | `1d` | Token expiration duration |
| `DATABASE_PATH` | `./data/booking.sqlite` | Path to persistent SQLite database file |

### 2. Start the Frontend SPA
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at **`http://localhost:5173`** and automatically proxies `/api/*` requests to `http://localhost:4000`.

### 3. Production Type-Check & Build
```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## Testing, Coverage & TDD Workflow

### Run Tests & Coverage
```bash
# Backend unit & integration tests (45 tests)
cd backend
npm test
npm run test:coverage

# Frontend unit, component & page tests (30 tests)
cd ../frontend
npm test
npm run test:coverage
```

### Latest Test & Coverage Summary
See [TEST_REPORT.md](TEST_REPORT.md) for the complete verbose output.

| Suite | Files | Passed | Statements | Branches | Functions | Lines |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Backend (`backend/`)** | 8 | **45 / 45** | **97.46%** | 88.44% | **100%** | **97.46%** |
| **Frontend (`frontend/`)** | 6 | **30 / 30** | **96.95%** | 90.31% | **96.44%** | **98.42%** |

### Red–Green–Refactor Commit History
The Git commit history demonstrates TDD across every backend module:
- **Auth:** `test(auth)` (Red) → `feat(auth)` (Green)
- **Events:** `test(events)` (Red) → `feat(events)` (Green)
- **Bookings:** `test(bookings)` (Red) → `feat(bookings)` (Green)
- **Validation & Refactors:** `refactor(controllers)` → `test(validation)` (Red) → `fix(events)` (Green) → `test(api)` (Red) → `feat(api)` (Green) → `test(backend)` & `test(frontend)`

---

## Application Screenshots

| 1. Landing Page (`/`) | 2. Onboarding Quiz (`/onboarding`) |
| :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing.png) | ![Onboarding Quiz](docs/screenshots/02-onboarding.png) |
| **3. Discovery Hub (`/discover`)** | **4. Search & Filter Catalog (`/events`)** |
| ![Discovery Hub](docs/screenshots/03-discover.png) | ![Search Catalog](docs/screenshots/04-search-catalog.png) |
| **5. 3D Stadium Seat Map (`/events/:id/book`)** | **6. Glassmorphic Confirmation Modal** |
| ![Stadium Seat Map](docs/screenshots/05-seat-map.png) | ![Confirmation Modal](docs/screenshots/06-confirmation-modal.png) |
| **7. My Bookings Wallet (`/bookings`)** | **8. Admin Console (`/admin`)** |
| ![My Bookings](docs/screenshots/07-my-bookings.png) | ![Admin Console](docs/screenshots/08-admin-console.png) |

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used directly in the IDE across requirement analysis, SOLID backend architecture design, Red–Green–Refactor TDD authoring, frontend UI/UX prototyping, live browser E2E verification, and test coverage hardening.
- **Chrome DevTools Browser Subagent:** Used to inspect design inspiration (`crewarcade.vercel.app`), verify all 9 live E2E flows in Chrome, audit console/network logs, and capture screenshots.

### How I Used AI
1. **Requirement Breakdown & Architecture:** Used Antigravity to audit the assessment PDF line by line, design repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`), and structure typed HTTP errors (`AppError`) before writing implementation code.
2. **Strict TDD (Red–Green–Refactor):** Instructed the AI to write failing unit and integration tests first (`Red`), verify failures in `vitest`, implement the minimal passing code (`Green`), and extract shared helpers (`parseIdParam`) during `Refactor`, committing each stage with `Co-authored-by:` trailers.
3. **UX Prototyping Before Coding:** Iterated visually with AI on a progressive 8-screen user flow (avoiding single-page clutter), reviewing `1440×900` mockups of every screen first—refining empty corner framing, adding a 3D-perspective stadium seat map, and placing the frosted glassmorphic confirmation popup over the live seat map.
4. **Edge-Case & Coverage Hardening:** Used AI to identify and test edge cases (`GET /api/events/:id` and embedded `event` summaries in `GET /api/bookings/me` for past bookings, custom glassmorphic `CustomSelect` replacing misaligned native `<select>` controls, concurrent seat-drop `400` recovery, leave-booking guards, and expanding test coverage to **97.46%** backend / **98.42%** frontend lines).

### Reflection on Workflow Impact
- **What Worked Best:** Prototyping visuals and edge cases *before* writing React code eliminated rework and prevented "generic template" UI clutter. Keeping strict Red–Green–Refactor commits ensured AI-generated backend code stayed grounded in verified test assertions.
- **Human Oversight Applied:** Manual visual inspection caught subtle UX issues AI initially missed—such as native OS `<select>` misalignment on macOS, dark calendar icons in dark mode, corner telemetry overlapping the navbar, and empty side margins—which were resolved cleanly before final verification.

*(All raw, unedited AI session logs are archived in [prompts/transcript.jsonl](prompts/transcript.jsonl).)*

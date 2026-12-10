# Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red-Green-Refactor)**, clean SOLID architecture, and persistent SQLite storage.

---

## Tech Stack

### Backend (`backend/`)
- **Runtime & Framework:** Node.js, TypeScript, Express
- **Database:** SQLite (`better-sqlite3` with WAL mode and foreign key constraints)
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs` password hashing, Role-Based Access Control (`user` / `admin`)
- **Validation:** `zod`
- **Testing:** Vitest & Supertest (with `@vitest/coverage-v8`)

### Frontend (`frontend/` — Planned)
- HTML5, CSS3, Tailwind CSS, React

---

## Local Setup & Run Instructions

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The API server starts on `http://localhost:4000` (health check at `GET /api/health`).

### Running Backend Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`, optional `role`)
- `POST /api/auth/login` — Authenticate and receive a JWT

### Events (JWT Protected)
- `GET /api/events` — List all upcoming events
- `GET /api/events/search` — Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create an event (**Admin only**)
- `PUT /api/events/:id` — Update an event (**Admin only**)
- `DELETE /api/events/:id` — Delete an event (**Admin only**)
- `POST /api/events/:id/add-seats` — Add seats to an event (**Admin only**)

### Bookings (JWT Protected)
- `POST /api/events/:id/book` — Book tickets (`{ "tickets": 2 }`)
- `GET /api/bookings/me` — View logged-in user's bookings
- `POST /api/bookings/:id/cancel` — Cancel a booking (owner only, before event start)

---

## Test Report Summary

Latest `npm run test:coverage` run:
- **Test Files:** 7 passed (7)
- **Tests:** 32 passed (32)
- **Coverage:** 89.65% statements/lines, 100% functions

---

## Screenshots

*(Screenshots of the final React + Tailwind application will be added here once the frontend is complete.)*

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used inside the IDE for architectural scaffolding, TDD test generation, implementation, TypeScript debugging, and Git workflow adherence.

### How I Used AI
- **Requirement Analysis & Architecture:** Used Antigravity to break down the assessment PDF line by line and design a SOLID layered backend (`repositories/`, `services/`, `controllers/`, `middlewares/`, `errors/`).
- **Test-Driven Development (Red-Green-Refactor):** Directed the AI to write failing unit and integration tests first (`Red`), verify the failures, then implement the repository/service/controller layers (`Green`), and extract shared helpers like `parseIdParam` (`Refactor`).
- **Verification & Debugging:** Used AI to resolve Express v5 `req.params.id` TypeScript typing issues and run end-to-end `curl` verification against a live SQLite-backed server.

### Reflection on Workflow Impact
- Using AI significantly accelerated boilerplate setup and helped maintain strict consistency across validation schemas, error handling, and test cases.
- Enforcing a strict **Red-Green-Refactor** commit sequence kept AI-generated code tightly scoped to verified requirements rather than speculative code.

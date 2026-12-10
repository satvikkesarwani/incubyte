# Test Report

**Command:** `cd backend && CI=true npx vitest run --coverage --reporter=verbose`  
**Result:** 7 test files passed (7), 36 tests passed (36)  
**Coverage:** 92.64% Statements/Lines, 81.49% Branches, 100% Functions

```text
 ✓ tests/unit/EventService.test.ts > EventService > creates an event with a unique event code
 ✓ tests/unit/EventService.test.ts > EventService > rejects creating an event with a duplicate event code
 ✓ tests/unit/EventService.test.ts > EventService > rejects updating an event to an already existing event code
 ✓ tests/unit/EventService.test.ts > EventService > lists only upcoming events
 ✓ tests/unit/EventService.test.ts > EventService > searches events by filters
 ✓ tests/unit/EventService.test.ts > EventService > adds seats to an existing event and rejects invalid seat counts
 ✓ tests/unit/EventService.test.ts > EventService > deletes an event and throws NotFoundError if missing
 ✓ tests/unit/BookingService.test.ts > BookingService > books tickets, calculates totalPrice, and decreases seatsAvailable
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects non-integer or < 1 ticket counts without changing seatsAvailable
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects booking more tickets than seatsAvailable without changing seatsAvailable
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects booking an event whose dateTime has already passed
 ✓ tests/unit/BookingService.test.ts > BookingService > lists only the logged-in user bookings
 ✓ tests/unit/BookingService.test.ts > BookingService > cancels a booking before event start and returns seatsAvailable
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects cancelling another user booking
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects cancelling a booking after the event has started
 ✓ tests/unit/BookingService.test.ts > BookingService > rejects cancelling an already cancelled booking
 ✓ tests/unit/BookingService.test.ts > BookingService > throws NotFoundError when booking or cancelling non-existent resources
 ✓ tests/unit/AuthService.test.ts > AuthService > registers a new user with hashed password and returns a JWT token
 ✓ tests/integration/api.test.ts > API Health & End-to-End Smoke Test > GET /api/health returns 200 ok
 ✓ tests/unit/AuthService.test.ts > AuthService > rejects duplicate email registration with ConflictError
 ✓ tests/integration/auth.test.ts > Auth API Integration > POST /api/auth/register creates a user and returns token
 ✓ tests/integration/auth.test.ts > Auth API Integration > POST /api/auth/register rejects duplicate email with 409
 ✓ tests/integration/events.test.ts > Events API Integration > enforces admin-only access on POST, PUT, DELETE /api/events and POST /add-seats
 ✓ tests/unit/AuthService.test.ts > AuthService > logs in an existing user with valid credentials and returns a JWT
 ✓ tests/integration/bookings.test.ts > Bookings API Integration > books tickets, persists booking record, decreases seats, and handles cancellation
 ✓ tests/unit/AuthService.test.ts > AuthService > rejects login with invalid password or unknown email
 ✓ tests/integration/events.test.ts > Events API Integration > rejects duplicate event codes on create and update with 409
 ✓ tests/integration/auth.test.ts > Auth API Integration > POST /api/auth/login authenticates valid user and rejects invalid credentials
 ✓ tests/integration/auth.test.ts > Auth API Integration > rejects unauthenticated requests to protected routes with 401
 ✓ tests/integration/auth.test.ts > Auth API Integration > rejects malformed registration and login payloads with 400
 ✓ tests/integration/bookings.test.ts > Bookings API Integration > rejects invalid ticket counts and past events without changing seatsAvailable
 ✓ tests/integration/events.test.ts > Events API Integration > lists upcoming events and searches by name, venue, category, date range, and price range
 ✓ tests/integration/events.test.ts > Events API Integration > updates, adds seats, and deletes an event as admin
 ✓ tests/integration/events.test.ts > Events API Integration > rejects invalid search price params and invalid event IDs with 400
 ✓ tests/integration/events.test.ts > Events API Integration > searches by venue and date range
 ✓ tests/integration/events.test.ts > Events API Integration > GET /api/events/:id returns a single event or 404 when missing

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   92.64 |    81.49 |     100 |   92.64 |
 src               |     100 |      100 |     100 |     100 |
  app.ts           |     100 |      100 |     100 |     100 |
 src/config        |   91.66 |    66.66 |     100 |   91.66 |
  database.ts      |    87.5 |    66.66 |     100 |    87.5 | 13-14
  env.ts           |     100 |      100 |     100 |     100 |
 src/controllers   |   89.94 |    82.43 |     100 |   89.94 |
  ...Controller.ts |     100 |    85.71 |     100 |     100 | 28,42
  ...Controller.ts |    84.9 |    61.53 |     100 |    84.9 | ...47,52-53,59-60
  ...Controller.ts |   88.88 |    87.23 |     100 |   88.88 | ...23-124,129-130
 src/errors        |     100 |      100 |     100 |     100 |
  AppError.ts      |     100 |      100 |     100 |     100 |
 src/middlewares   |   86.66 |    76.92 |     100 |   86.66 |
  ...Middleware.ts |      75 |       75 |     100 |      75 | 9-11
  ...Middleware.ts |      85 |    85.71 |     100 |      85 | 19-21
  ...Middleware.ts |     100 |       50 |     100 |     100 | 16
 src/repositories  |   94.14 |    69.81 |     100 |   94.14 |
  ...Repository.ts |   93.75 |    46.66 |     100 |   93.75 | 69-70,107-108
  ...Repository.ts |    94.2 |    82.14 |     100 |    94.2 | ...55-156,175-176
  ...Repository.ts |   94.59 |       70 |     100 |   94.59 | 40-41
 ...ies/interfaces |       0 |        0 |       0 |       0 |
  ...Repository.ts |       0 |        0 |       0 |       0 |
  ...Repository.ts |       0 |        0 |       0 |       0 |
  ...Repository.ts |       0 |        0 |       0 |       0 |
 src/routes        |     100 |      100 |     100 |     100 |
  authRoutes.ts    |     100 |      100 |     100 |     100 |
  bookingRoutes.ts |     100 |      100 |     100 |     100 |
  eventRoutes.ts   |     100 |      100 |     100 |     100 |
 src/services      |   91.25 |     87.5 |     100 |   91.25 |
  AuthService.ts   |   96.22 |     90.9 |     100 |   96.22 | 39-40
  ...ingService.ts |   90.47 |    89.65 |     100 |   90.47 | 37-38,69-70,78-79
  EventService.ts  |   88.05 |    83.33 |     100 |   88.05 | ...57,61-62,85-86
 src/utils         |     100 |       80 |     100 |     100 |
  parseId.ts       |     100 |       80 |     100 |     100 | 7
```

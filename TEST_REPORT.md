# Full-Stack Test & Coverage Report

**Total Automated Tests:** **75 passed (75)** across **14 test files** (8 backend + 6 frontend)

| Suite | Test Files | Tests Passed | Statements | Branches | Functions | Lines |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Backend (`backend/`)** | 8 | 45 / 45 | **97.46%** | 88.44% | **100%** | **97.46%** |
| **Frontend (`frontend/`)** | 6 | 30 / 30 | **96.95%** | 90.31% | **96.44%** | **98.42%** |

---

## 1. Backend Test & Coverage Output
`cd backend && CI=true npx vitest run --coverage --reporter=verbose`

```text

[1m[7m[36m RUN [39m[27m[22m [36mv2.1.9 [39m[90m/Users/satvikkesarwani/Desktop/incubyte/backend[39m
      [2mCoverage enabled with [22m[33mv8[39m

 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mcreates an event with a unique event code
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mrejects creating an event with a duplicate event code
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mrejects updating an event to an already existing event code
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mlists only upcoming events
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22msearches events by filters
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22madds seats to an existing event and rejects invalid seat counts
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mdeletes an event and throws NotFoundError if missing
 [32m✓[39m tests/unit/EventService.test.ts[2m > [22mEventService[2m > [22mthrows NotFoundError for missing events on get, update, and repository null responses
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mbooks tickets, calculates totalPrice, and decreases seatsAvailable
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects non-integer or < 1 ticket counts without changing seatsAvailable
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects booking more tickets than seatsAvailable without changing seatsAvailable
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects booking an event whose dateTime has already passed
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mlists only the logged-in user bookings
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mcancels a booking before event start and returns seatsAvailable
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects cancelling another user booking
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects cancelling a booking after the event has started
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mrejects cancelling an already cancelled booking
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mthrows NotFoundError when booking or cancelling non-existent resources
 [32m✓[39m tests/unit/BookingService.test.ts[2m > [22mBookingService[2m > [22mhandles repository edge failures during book and cancel
 [32m✓[39m tests/unit/middlewaresAndUtils.test.ts[2m > [22mMiddlewares, Database & Utils[2m > [22mauthMiddleware rejects missing, non-Bearer, and empty Bearer headers
 [32m✓[39m tests/unit/middlewaresAndUtils.test.ts[2m > [22mMiddlewares, Database & Utils[2m > [22madminMiddleware rejects missing req.user and non-admin role
 [32m✓[39m tests/unit/middlewaresAndUtils.test.ts[2m > [22mMiddlewares, Database & Utils[2m > [22merrorMiddleware formats AppError and generic Error responses
 [32m✓[39m tests/unit/middlewaresAndUtils.test.ts[2m > [22mMiddlewares, Database & Utils[2m > [22mparseIdParam handles strings, arrays, and invalid inputs
 [32m✓[39m tests/unit/middlewaresAndUtils.test.ts[2m > [22mMiddlewares, Database & Utils[2m > [22mcreateDatabase creates nested directories and EventRepository handles edge updates
 [32m✓[39m tests/unit/AuthService.test.ts[2m > [22mAuthService[2m > [22mregisters a new user with hashed password and returns a JWT token[33m 467[2mms[22m[39m
 [32m✓[39m tests/unit/AuthService.test.ts[2m > [22mAuthService[2m > [22mrejects duplicate email registration with ConflictError[33m 570[2mms[22m[39m
 [32m✓[39m tests/integration/auth.test.ts[2m > [22mAuth API Integration[2m > [22mPOST /api/auth/register creates a user and returns token[33m 777[2mms[22m[39m
 [32m✓[39m tests/integration/auth.test.ts[2m > [22mAuth API Integration[2m > [22mPOST /api/auth/register rejects duplicate email with 409
 [32m✓[39m tests/unit/AuthService.test.ts[2m > [22mAuthService[2m > [22mlogs in an existing user with valid credentials and returns a JWT[33m 515[2mms[22m[39m
 [32m✓[39m tests/integration/api.test.ts[2m > [22mAPI Health & End-to-End Smoke Test[2m > [22mGET /api/health returns 200 ok
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22menforces admin-only access on POST, PUT, DELETE /api/events and POST /add-seats[33m 1051[2mms[22m[39m
 [32m✓[39m tests/integration/bookings.test.ts[2m > [22mBookings API Integration[2m > [22mbooks tickets, persists booking record, decreases seats, and handles cancellation[33m 1310[2mms[22m[39m
 [32m✓[39m tests/unit/AuthService.test.ts[2m > [22mAuthService[2m > [22mrejects login with invalid password or unknown email[33m 460[2mms[22m[39m
 [32m✓[39m tests/unit/AuthService.test.ts[2m > [22mAuthService[2m > [22mrejects registration with blank name or short password
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mrejects duplicate event codes on create and update with 409[33m 478[2mms[22m[39m
 [32m✓[39m tests/integration/auth.test.ts[2m > [22mAuth API Integration[2m > [22mPOST /api/auth/login authenticates valid user and rejects invalid credentials[33m 682[2mms[22m[39m
 [32m✓[39m tests/integration/auth.test.ts[2m > [22mAuth API Integration[2m > [22mrejects unauthenticated requests to protected routes with 401
 [32m✓[39m tests/integration/auth.test.ts[2m > [22mAuth API Integration[2m > [22mrejects malformed registration and login payloads with 400
 [32m✓[39m tests/integration/bookings.test.ts[2m > [22mBookings API Integration[2m > [22mrejects invalid ticket counts and past events without changing seatsAvailable[33m 703[2mms[22m[39m
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mlists upcoming events and searches by name, venue, category, date range, and price range[33m 475[2mms[22m[39m
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mupdates, adds seats, and deletes an event as admin[33m 374[2mms[22m[39m
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mrejects invalid search price params and invalid event IDs with 400
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22msearches by venue and date range
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mGET /api/events/:id returns a single event or 404 when missing
 [32m✓[39m tests/integration/events.test.ts[2m > [22mEvents API Integration[2m > [22mrejects invalid create, update, add-seats payloads and maxPrice filter with 400

[2m Test Files [22m [1m[32m8 passed[39m[22m[90m (8)[39m
[2m      Tests [22m [1m[32m45 passed[39m[22m[90m (45)[39m
[2m   Start at [22m 11:39:52
[2m   Duration [22m 7.26s[2m (transform 1.10s, setup 0ms, collect 5.11s, tests 9.45s, environment 7ms, prepare 12.16s)[22m

[34m % [39m[2mCoverage report from [22m[33mv8[39m
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.46 |    88.44 |     100 |   97.46 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |     100 |    42.85 |     100 |     100 |                   
  database.ts      |     100 |      100 |     100 |     100 |                   
  env.ts           |     100 |        0 |     100 |     100 | 6-9               
 src/controllers   |   94.97 |    86.25 |     100 |   94.97 |                   
  ...Controller.ts |     100 |    85.71 |     100 |     100 | 28,42             
  ...Controller.ts |    84.9 |    64.28 |     100 |    84.9 | ...47,52-53,59-60 
  ...Controller.ts |   98.14 |     92.3 |     100 |   98.14 | 48-49             
 src/errors        |     100 |      100 |     100 |     100 |                   
  AppError.ts      |     100 |      100 |     100 |     100 |                   
 src/middlewares   |     100 |      100 |     100 |     100 |                   
  ...Middleware.ts |     100 |      100 |     100 |     100 |                   
  ...Middleware.ts |     100 |      100 |     100 |     100 |                   
  ...Middleware.ts |     100 |      100 |     100 |     100 |                   
 src/repositories  |   96.65 |    76.78 |     100 |   96.65 |                   
  ...Repository.ts |   93.75 |    46.66 |     100 |   93.75 | 69-70,107-108     
  ...Repository.ts |   98.55 |    93.54 |     100 |   98.55 | 55-56             
  ...Repository.ts |   94.59 |       70 |     100 |   94.59 | 40-41             
 ...ies/interfaces |       0 |        0 |       0 |       0 |                   
  ...Repository.ts |       0 |        0 |       0 |       0 |                   
  ...Repository.ts |       0 |        0 |       0 |       0 |                   
  ...Repository.ts |       0 |        0 |       0 |       0 |                   
 src/routes        |     100 |      100 |     100 |     100 |                   
  authRoutes.ts    |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts   |     100 |      100 |     100 |     100 |                   
 src/services      |    98.9 |    98.57 |     100 |    98.9 |                   
  AuthService.ts   |     100 |      100 |     100 |     100 |                   
  ...ingService.ts |     100 |      100 |     100 |     100 |                   
  EventService.ts  |   97.01 |    96.29 |     100 |   97.01 | 56-57             
 src/utils         |     100 |      100 |     100 |     100 |                   
  parseId.ts       |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

---

## 2. Frontend Test & Coverage Output
`cd frontend && CI=true npx vitest run --coverage --reporter=verbose`

```text

[1m[30m[46m RUN [49m[39m[22m [36mv5.1.2 [39m[90m/Users/satvikkesarwani/Desktop/incubyte/frontend[39m
      [2mCoverage enabled with [22m[33mv8[39m

 [32m✓[39m tests/unit/api.test.ts[2m > [22mAPI client and resource modules[2m > [22mattaches JWT token, handles 401 unauthorized handler, non-JSON error, and network failure[32m 17[2mms[22m[39m
 [32m✓[39m tests/unit/api.test.ts[2m > [22mAPI client and resource modules[2m > [22mcalls auth, events, and bookings API endpoints with expected paths and payloads[32m 4[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mrecommendations utils[2m > [22mreturns themed styles for known and unknown categories[32m 5[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mrecommendations utils[2m > [22mranks upcoming events using category, budget, venue, timeHorizon, searchSignals, and soldOut penalty[32m 5[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mrecommendations utils[2m > [22mformats dates and detects started events safely[32m 83[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mstorage utils[2m > [22mhandles pending and user preferences and malformed JSON safely[32m 4[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mstorage utils[2m > [22mmanages bookmarks, search signals, booking seats, reminders, and arena capacity[32m 2[2mms[22m[39m
 [32m✓[39m tests/unit/utils.test.ts[2m > [22mticketPass utils[2m > [22mdownloads HTML ticket pass and .ics calendar reminder[32m 31[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart1.test.tsx[2m > [22mLanding, Auth & Onboarding Pages[2m > [22mLandingPage routes guest to /onboarding and onboarded user to /discover[32m 140[2mms[22m[39m
 [32m✓[39m tests/components/components.test.tsx[2m > [22mEventCard[2m > [22mrenders available, filling fast, sold out, and started states properly[33m 327[2mms[22m[39m
 [32m✓[39m tests/components/components.test.tsx[2m > [22mCustomSelect[2m > [22mopens dropdown, selects option, and closes on Escape or outside click[32m 63[2mms[22m[39m
 [32m✓[39m tests/components/components.test.tsx[2m > [22mAuthContext, ToastContext, Navbar, ArchitecturalShell & RouteGuards[2m > [22mthrows when useAuth or useToast are used outside providers[32m 14[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart1.test.tsx[2m > [22mLanding, Auth & Onboarding Pages[2m > [22mOnboardingPage walks through 3 steps, back, skip, and saves pending preferences for guest[32m 176[2mms[22m[39m
 [32m✓[39m tests/components/components.test.tsx[2m > [22mAuthContext, ToastContext, Navbar, ArchitecturalShell & RouteGuards[2m > [22mmerges pending prefs on login, handles malformed stored user, and auto-dismisses toasts[32m 34[2mms[22m[39m
 [32m✓[39m tests/components/components.test.tsx[2m > [22mAuthContext, ToastContext, Navbar, ArchitecturalShell & RouteGuards[2m > [22mrenders Navbar, ArchitecturalShell, and enforces ProtectedRoute and AdminRoute[32m 71[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mNavbar & RouteGuards full coverage[2m > [22mclicks all desktop and mobile Navbar links for admin and handles ProtectedRoute redirect & AdminRoute pass[32m 237[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mLandingPage secondary button, OnboardingPage authenticated finish, and AuthPage edge validations[33m 362[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart1.test.tsx[2m > [22mLanding, Auth & Onboarding Pages[2m > [22mAuthPage handles validation, password toggle, registration, and login errors[32m 274[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart2.test.tsx[2m > [22mSeatBookingPage[2m > [22mhandles auto-pick, zoom, leave guard, seat-drop 400 recovery, booking, reminder, and ticket download[33m 644[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart2.test.tsx[2m > [22mSeatBookingPage[2m > [22mshows unavailable/sold-out/invalid-id states cleanly[32m 38[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart2.test.tsx[2m > [22mMyBookingsPage & AdminEventsPage & App[2m > [22mMyBookingsPage handles upcoming/archive tabs, ticket download, and booking cancellation[32m 125[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart1.test.tsx[2m > [22mDiscoverPage & EventsPage[2m > [22mDiscoverPage handles error retry, bookmarks strip, recommendations, search, and admin empty state[32m 198[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart1.test.tsx[2m > [22mDiscoverPage & EventsPage[2m > [22mEventsPage filters, validates price/date ranges, sorts, hides sold out, and resets chips[32m 290[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mDiscoverPage quick category, bookmark toggle, and EventsPage date validation & zero results[33m 447[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart2.test.tsx[2m > [22mMyBookingsPage & AdminEventsPage & App[2m > [22mAdminEventsPage handles create, edit, add-seats, and delete event flows[32m 283[2mms[22m[39m
 [32m✓[39m tests/pages/pagesPart2.test.tsx[2m > [22mMyBookingsPage & AdminEventsPage & App[2m > [22mApp renders landing route cleanly[32m 19[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mSeatBookingPage manual seat click, clear, leave page, and started event banner[32m 166[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mMyBookingsPage error retry, keep pass, and AdminEventsPage validation & cancel branches[32m 170[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mcovers remaining Navbar unauth mobile menu, Discover book click, EventsPage bookmark/book/clear, SeatBooking edge, and Admin negative validations[32m 197[2mms[22m[39m
 [32m✓[39m tests/pages/edgeCoverage.test.tsx[2m > [22mAdditional Page Edge Coverage[2m > [22mpushes EventsPage, SeatBookingPage, and Navbar to 97-98%+ coverage[33m 307[2mms[22m[39m

[2m Test Files [22m [1m[32m6 passed[39m[22m[90m (6)[39m
[2m      Tests [22m [1m[32m30 passed[39m[22m[90m (30)[39m
[2m   Start at [22m 11:40:01
[2m   Duration [22m 5.34s[2m (environment 53%, tests 22%, setup 15%, import 6%, worker 2%, transform 2%)[22m

[34m % [39m[2mCoverage report from [22m[33mv8[39m
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.95 |    90.31 |   96.44 |   98.42 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |     100 |      100 |     100 |     100 |                   
  auth.ts          |     100 |      100 |     100 |     100 |                   
  bookings.ts      |     100 |      100 |     100 |     100 |                   
  client.ts        |     100 |      100 |     100 |     100 |                   
  events.ts        |     100 |      100 |     100 |     100 |                   
 src/components    |     100 |    96.49 |     100 |     100 |                   
  ...uralShell.tsx |     100 |      100 |     100 |     100 |                   
  CustomSelect.tsx |     100 |    89.28 |     100 |     100 | 39-44,75          
  EventCard.tsx    |     100 |      100 |     100 |     100 |                   
  Navbar.tsx       |     100 |    97.56 |     100 |     100 | 42                
  RouteGuards.tsx  |     100 |      100 |     100 |     100 |                   
 src/context       |   98.33 |      100 |   95.23 |   98.03 |                   
  AuthContext.tsx  |   97.36 |      100 |   88.88 |   97.14 | 47                
  ToastContext.tsx |     100 |      100 |     100 |     100 |                   
 src/pages         |   95.81 |    87.12 |   95.48 |   97.84 |                   
  ...ventsPage.tsx |   96.09 |    83.82 |     100 |   98.27 | 74,189            
  AuthPage.tsx     |   97.91 |    93.54 |      90 |   97.87 | 227               
  DiscoverPage.tsx |   97.05 |    71.73 |   95.65 |   98.36 | 285               
  EventsPage.tsx   |   98.47 |     92.3 |     100 |     100 | ...13,149,165-168 
  LandingPage.tsx  |     100 |    91.66 |     100 |     100 | 61                
  ...kingsPage.tsx |   95.08 |    75.32 |   94.44 |   98.18 | 127               
  ...rdingPage.tsx |   95.55 |    96.96 |   90.47 |   97.61 | 104               
  ...okingPage.tsx |   92.69 |    88.63 |   93.02 |   95.62 | ...00-201,269,338 
 src/utils         |   99.15 |     98.5 |   96.77 |     100 |                   
  ...mendations.ts |     100 |    98.11 |     100 |     100 | 118               
  storage.ts       |     100 |      100 |     100 |     100 |                   
  ticketPass.ts    |   95.65 |      100 |      80 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

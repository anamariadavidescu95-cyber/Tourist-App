# Technical documentation

Travel agency app: **FastAPI + SQLAlchemy + SQLite** backend (`BE/`) and **React + TypeScript + MUI + Vite** frontend (`FE/`).
Backend: `http://localhost:8080`. The CORS whitelist allows only the origin `http://localhost:3000` (`main.py`).

---

## 1. Backend (`BE/`)

### 1.1 File map

| File | Role |
|---|---|
| `main.py` | FastAPI app, CORS, all public/user routes, mounts the admin router, calls `ensure_schema()` at import |
| `admin.py` | Router with prefix `/admin` (stats, users, bookings, messages, chat) |
| `deps.py` | Shared dependencies: `get_db`, `get_current_user_id`, `get_admin_user_id` |
| `security.py` | bcrypt hashing + JWT create/verify (reads `.env`) |
| `database.py` | SQLite engine (`./travel.db`), `SessionLocal`, `Base`, `ensure_schema()` |
| `llm.py` | Prompt building + OpenAI-compatible call + keyword fallback for the admin chat |
| `create_admin.py` | CLI to create/promote an admin |
| `seed_packages.py` | Seeds sample packages |
| `models/` | SQLAlchemy tables |
| `schemas/` | Pydantic request models (validation) |
| `tests/` | pytest suite (in-memory SQLite) |

### 1.2 Database (SQLite, `travel.db`)

| Table | Columns |
|---|---|
| `users` | id, username (unique), first_name, last_name, email (unique), password (bcrypt hash), **is_admin** (bool, default 0) |
| `packages` | id, title, destination, price (float), description, available_seats, duration (string), image_url, start_date (string `YYYY-MM-DD`) |
| `package_images` | id, package_id → packages, url, position (extra gallery images) |
| `bookings` | id, user_id → users, package_id → packages, booking_date (UTC now), number_of_people, status (`pending`/`confirmed`/`cancelled`, default `pending`) |
| `favorites` | id, user_id → users, package_id → packages |
| `contact_messages` | id, name, email, message, created_at |

`ensure_schema()` runs `Base.metadata.create_all` and, if `users.is_admin` is missing in an old DB, runs
`ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT 0` (auto-migration).

### 1.3 Authentication & authorization

- **Register** stores `hash_password(password)` (passlib bcrypt). Plain passwords are never stored.
- **Login** → `create_access_token({"sub": username, "user_id": id})`: a JWT signed with `SECRET_KEY`/`ALGORITHM` (HS256), expiry `ACCESS_TOKEN_EXPIRE_MINUTES`.
- The frontend stores the token in `localStorage["access_token"]` and sends `Authorization: Bearer <token>`.
- Dependencies (`deps.py`):
  - `get_current_user_id` – `HTTPBearer` (missing header → 403 from FastAPI), `verify_token`; invalid/expired → **401** `Invalid or expired token`; returns `user_id`.
  - `get_admin_user_id` – depends on the above, loads the user; not admin → **403** `Admin access required`.
- Levels used below: **Public** (no token), **User** (`get_current_user_id`), **Admin** (`get_admin_user_id`).

`.env` (in `BE/`): `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, optional `LLM_API_KEY`, `LLM_MODEL` (default `gpt-4o-mini`), `LLM_BASE_URL` (default `https://api.openai.com/v1`).

### 1.4 API reference

Error bodies are `{"detail": "..."}`. Validation failures return **422**.

#### Public / catalogue

**`GET /destinations/popular?limit=5`** – Public
- Impl: loads all packages and all `Booking.package_id`; counts bookings per package, then groups by `destination` (sum of bookings, number of packages, image of the first package seen). Sorted by bookings desc, packages desc, name. `limit` is clamped to 1–20.
- Returns: `[{destination, image_url, bookings, packages}]`.
- FE: `getPopularDestinations()` (`packageService.ts`) → `PopularDestinations` component on Home.

**`GET /packages`** – Public
- Impl: `db.query(Package).all()`. Returns the raw package list (`id,title,destination,price,description,available_seats,duration,image_url,start_date`).
- FE: `getPackages()` → `PackageCard` list (Home), `AdminPackages`.

**`GET /packages/{package_id}`** – Public
- Impl: finds the package (404 `Package not found`). Collects extra images from `package_images` ordered by `position,id`; `images` = `[image_url]` + extra URLs without duplicates.
- Returns: package fields + `images: string[]`.
- FE: `getPackage(id)` → `PackageDetails` page (carousel uses `images`).

**`POST /contact`** – Public, status 201
- Body (`ContactCreate`): `name` 1–100, `email` 3–200 matching `^[^@\s]+@[^@\s]+\.[^@\s]+$`, `message` 1–2000. Values are `.strip()`ped and saved in `contact_messages`.
- Returns `{"message": "Message received"}`.
- FE: `sendContactMessage()` (`contact.ts`) → `Contact` page.

#### Accounts

**`POST /register`** – Public
- Body (`User`): `username, first_name, last_name, email, password`.
- Impl: 400 `Username already exists` / `Email already exists` if taken; creates `User` with hashed password (`is_admin` defaults false); returns the user row.
- FE: `registerUser()` (`userService.ts`, default export) → `Register` page. The FE maps `first_name/last_name` to camelCase.

**`POST /login`** – Public
- Body (`LoginRequest`): `identifier` (username **or** email), `password`.
- Impl: `User.username == identifier OR User.email == identifier`; wrong user or password → **401** `Invalid credentials` (same message for both).
- Returns `{"access_token": "...", "token_type": "bearer"}`.
- FE: `login()` → `Login` page, which stores `access_token` in `localStorage`, calls `getCurrentUser()` and navigates to `/admin` for admins or `/` otherwise.

**`GET /me`** – User
- Impl: loads the user from the token id (401 `User not found` if deleted).
- Returns `{id, username, first_name, last_name, email, is_admin}`.
- FE: `getCurrentUser()` → used by `Layout` (admin shell), `AdminRoute`, `BookingDialog`, `Login`.

#### Bookings (all User, scoped to the caller)

**`GET /bookings`**
- Impl (`_bookings_for_user`): `Booking LEFT JOIN Package WHERE Booking.user_id = caller`.
- Returns `[{id, user_id, package_id, booking_date, number_of_people, status, package_title, destination, start_date, duration, image_url}]`.
- FE: `getBookings()` (`booking.ts`, maps to camelCase via `mapBooking`) → `Booking` page, `Calendar` page, customer `Chatbot`; `getBookedPackageIds()` builds a `Set` of package ids for `PackageCard`, `PackageDetails`, `Favorites` (to disable "Book" on already-booked trips).

**`GET /bookings/{booking_id}`**
- Impl: filter by id **and** `user_id = caller`; 404 `Booking not found` (users can't read others' bookings). Returns the raw booking row. *(Not called by the FE.)*

**`POST /bookings`** – status 201
- Body: `package_id: int`, `number_of_people: int > 0`.
- Impl, in order: 404 `Package not found`; 409 `You have already booked this package` (one booking per user per package); 400 `Not enough available seats`; then `available_seats -= number_of_people`, inserts booking with `status="pending"`, commits (seats + booking in one transaction).
- FE: `createBooking()` → `BookingDialog` (number input clamped to ≥1; 401 → logout).

#### Favorites (User)

**`POST /favorites`** – body `{package_id}`. Impl: verifies token, if already present returns `{"message":"Already in favorites"}` (idempotent), else inserts and returns `{"message":"Added to favorites"}`. FE: `addFavorite()` → `PackageCard`, `PackageDetails`.

**`GET /favorites`** – Impl: `Package JOIN Favorite WHERE user_id = caller`, `DISTINCT`. Returns package objects. FE: `getFavorites()` → `Favorites` page, heart state in `PackageCard`/`PackageDetails`.

**`DELETE /favorites/{package_id}`** – Impl: deletes the caller's row(s) and returns `{"message":"Removed"}` (no error if absent). FE: `removeFavorite()` → `Favorites`, `PackageCard`, `PackageDetails`.

#### Package management (Admin)

**`POST /packages`** / **`PUT /packages/{id}`** / **`DELETE /packages/{id}`** – Admin
- Body (`Package` schema): `title, destination, description, duration` strings; `price > 0`; `available_seats >= 0`; `image_url`; `start_date` (`YYYY-MM-DD`).
- POST: creates and returns the package. PUT: 404 if missing, overwrites all 8 fields, returns `{"message":"Package {id} updated successfully."}`. DELETE: deletes if present and always returns `{"message":"Package {id} deleted successfully."}`.
- FE: `createPackage / updatePackage / deletePackage` (`admin.ts`) → `AdminPackages` tab.

#### User listing (Admin)

**`GET /users`** – returns all user rows (**includes** the password hash, so it is admin-only). **`GET /users/{user_id}`** – returns one user row. *(Not called by the FE; the backoffice uses `/admin/users`.)*

#### Customer chat

**`POST /chat`** – optional auth (`HTTPBearer(auto_error=False)`), response `{reply}`
- Body (`ChatRequest`): `messages` 1–20 items, each `{role: "user"|"assistant", content: 1–1000 chars}`.
- Impl: if a valid token is present, loads **only the caller's** bookings (`_bookings_for_user`); otherwise tells the model the user is not logged in. `llm.build_messages` = system prompt + booking context + history, then `llm.chat_completion`.
- Errors: **503** `Chat assistant is not configured` (no `LLM_API_KEY`), **502** `Chat assistant is unavailable` (provider error/timeout).
- FE: `askAssistant(history)` (`chatbot.ts`, sends the last 10 turns) → `Chatbot` component; on failure the FE answers with the rule-based `detectIntent` / `buildBookingReply` using `getBookings()`.

#### Admin router (`/admin/*`, all **Admin**)

**`GET /admin/stats`** – Impl: bookings grouped by status (zero-filled for the 3 statuses); revenue = Σ `number_of_people × price` over non-cancelled bookings; counts of users/packages/bookings/messages. Returns `{users, packages, bookings, messages, bookings_by_status, revenue}`. FE: `getStats()` → `AdminDashboard`, admin chatbot fallback.

**`GET /admin/users`** – Each user with `id, username, first_name, last_name, email, is_admin, bookings` (booking count, via `GROUP BY user_id`). No password. FE: `getAdminUsers()` → `AdminUsers`.

**`PATCH /admin/users/{user_id}`** – Body `{is_admin: bool}`. 404 if unknown; **400** `You cannot remove your own admin rights` when an admin demotes themselves. Returns `{id, is_admin}`. FE: `setUserAdmin()` → "Make admin" button in `AdminUsers`.

**`GET /admin/bookings`** – `Booking LEFT JOIN Package LEFT JOIN User`, newest first. Items: `id, user_id, username, email, full_name, package_id, package_title, destination, start_date, booking_date, number_of_people, status`. FE: `getAdminBookings()` → `AdminBookings`.

**`PATCH /admin/bookings/{booking_id}`** – Body `{status: "pending"|"confirmed"|"cancelled"}`. 404 if missing. Seat logic:
- not cancelled → cancelled: `available_seats += people`;
- cancelled → anything else: needs `available_seats >= people` (else **400** `Not enough available seats`), then `available_seats -= people`.
Returns `{id, status}`. FE: `setBookingStatus()` → status select in `AdminBookings`.

**`GET /admin/messages`** – All contact messages, newest first (`id, name, email, message, created_at`). FE: `getAdminMessages()` → `AdminMessages`.

**`POST /admin/chat`** – Same body/response as `/chat`.
- Impl: builds a text context from `stats`, all packages, users, bookings ("Who booked each package" grouped section with name/email/people/status, plus the bookings list), and the latest messages. Each section is capped at 50 lines (`(+N more not shown)`), messages truncated to 300 chars and flagged as untrusted in the system prompt (prompt-injection mitigation). The model is read-only.
- If the LLM is not configured or fails, it **does not error**: `llm.rule_based_admin_reply` answers by keywords (package/destination name → its bookers, username/email → that user's bookings, `pending|confirmed|cancelled` → matching bookings, otherwise stats + examples). Reply is prefixed `(AI assistant offline - …)`.
- FE: `askAssistant(history, true)` → `Chatbot admin`; if the HTTP call itself fails the FE shows `summarizeStats(getStats())`.

### 1.5 LLM integration (`llm.py`)

`chat_completion(messages)` POSTs `{LLM_BASE_URL}/chat/completions` with `Authorization: Bearer <LLM_API_KEY>`, body `{model, messages, temperature: 0.3}`, timeout 30 s, and returns `choices[0].message.content`. Missing key → `LLMNotConfigured`; HTTP/JSON problems → `LLMError`. Works with any OpenAI-compatible provider via `LLM_BASE_URL`. Data is injected into the system prompt on every request (no database access by the model, no stored conversation).

### 1.6 Admin account

`ADMIN_PASSWORD='...' venv/bin/python create_admin.py --username admin --email admin@example.com` creates the user (or promotes/updates the password of an existing username). Password ≥ 8 chars; prompted if `ADMIN_PASSWORD` is unset. Alternatively an admin can click "Make admin" in Backoffice → Users.

---

## 2. Frontend (`FE/src/`)

### 2.1 Structure

| Path | Role |
|---|---|
| `App.tsx` | Router + routes |
| `components/Layout.tsx` | Shell: `Navbar`, `<Outlet/>`, `Footer`, `Chatbot`; admin redirect logic |
| `components/Navbar.tsx`, `Header.tsx`, `Footer.tsx` | Navigation |
| `components/ProtectedRoute.tsx`, `AdminRoute.tsx` | Route guards |
| `components/PackageCard.tsx`, `PackageFilterBar.tsx`, `ImageCarousel.tsx`, `PopularDestinations.tsx`, `BookingDialog.tsx` | Package UI |
| `components/Chatbot.tsx` | Floating chat widget (customer + admin) |
| `pages/` | Home, PackageDetails, Login, Register, Booking, Calendar, Favorites, About, Contact, Admin (+ `pages/admin/` tabs) |
| `services/` | All HTTP calls (one `API_URL = "http://localhost:8080"` constant per file) |
| `types/` | TS types (`Package`, `Booking`, `User`) |

### 2.2 Routes (`App.tsx`)

| Path | Page | Guard |
|---|---|---|
| `/` | Home | – |
| `/packages/:id` | PackageDetails | – |
| `/register`, `/login` | Register, Login | – |
| `/about`, `/contact` | About, Contact | – |
| `/calendar` | Calendar | `ProtectedRoute` |
| `/favorites` | Favorites | `ProtectedRoute` |
| `/bookings` | Booking (my bookings) | `ProtectedRoute` |
| `/admin` | Admin backoffice | `AdminRoute` |

All routes render inside `Layout`.

### 2.3 Auth on the client

`services/auth.ts`:
- `getAuthHeaders()` → `{Authorization: "Bearer <localStorage.access_token>"}`
- `getAuthToken()`, `isAuthenticated()` (token exists), `logout()` (removes the token).

`ProtectedRoute`: not authenticated → `<Navigate to="/login">`.
`AdminRoute`: not authenticated → `/login`; otherwise calls `getCurrentUser()` (`GET /me`) and renders children only if `isAdmin`, else redirects to `/`.
`Layout`: fetches `getCurrentUser()` keyed by the token. For an admin, any path other than `/admin` is redirected to `/admin`, the footer is hidden, and `Navbar` receives `isAdmin` (shows only *Backoffice* + *Logout*). It always renders `<Chatbot admin={isAdmin} />`.

### 2.4 Services: how each API is called

All use `fetch`, JSON bodies, and throw `Error` on a non-OK status. Snake_case API fields are mapped to camelCase types by `mapPackage`, `mapBooking`, `mapUser`.

| Function (file) | HTTP | Auth header | Used by |
|---|---|---|---|
| `getPackages()` (`packageService.ts`) | `GET /packages` | no | PackageCard (Home), AdminPackages |
| `getPackage(id)` | `GET /packages/:id` | no | PackageDetails |
| `getPopularDestinations()` | `GET /destinations/popular` | no | PopularDestinations |
| `registerUser(data)` (`userService.ts`) | `POST /register` | no | Register |
| `login({identifier,password})` | `POST /login` | no | Login |
| `getCurrentUser()` | `GET /me` | yes | Layout, AdminRoute, BookingDialog, Login |
| `createBooking({packageId,numberOfPeople})` (`booking.ts`) | `POST /bookings` | yes | BookingDialog |
| `getBookings()` | `GET /bookings` | yes | Booking, Calendar, Chatbot |
| `getBookedPackageIds()` | `GET /bookings` → `Set<string>` | yes | PackageCard, PackageDetails, Favorites |
| `addFavorite(id)` (`favorite.ts`) | `POST /favorites` | yes | PackageCard, PackageDetails |
| `getFavorites()` | `GET /favorites` | yes | PackageCard, PackageDetails, Favorites |
| `removeFavorite(id)` | `DELETE /favorites/:id` | yes | PackageCard, PackageDetails, Favorites |
| `sendContactMessage(data)` (`contact.ts`) | `POST /contact` | no | Contact |
| `askAssistant(history, admin?)` (`chatbot.ts`) | `POST /chat` or `/admin/chat` (last 10 turns) | only if logged in | Chatbot |
| `getStats()` (`admin.ts`) | `GET /admin/stats` | yes | AdminDashboard, Chatbot (admin fallback) |
| `getAdminUsers()` / `setUserAdmin(id,bool)` | `GET /admin/users` / `PATCH /admin/users/:id` | yes | AdminUsers |
| `getAdminBookings()` / `setBookingStatus(id,status)` | `GET /admin/bookings` / `PATCH /admin/bookings/:id` | yes | AdminBookings |
| `getAdminMessages()` | `GET /admin/messages` | yes | AdminMessages |
| `createPackage / updatePackage / deletePackage` | `POST /packages`, `PUT /packages/:id`, `DELETE /packages/:id` | yes | AdminPackages |

`admin.ts` uses a shared `request<T>(path, method, body)` helper: adds JSON `Content-Type` only when a body exists, always adds the auth header, and on error throws `Error(detail)` using the backend's `detail` message when present (so the UI can show e.g. "Not enough available seats").

Data loading in the backoffice tabs uses the `useLoad(loader)` hook (loading/error/data + reload).

### 2.5 Chatbot flow (`Chatbot.tsx` + `services/chatbot.ts`)

1. The user sends a message; the conversation is kept in component state.
2. **Customer**: always tries `askAssistant(history)` → `/chat` first. On error (503/502/network) it falls back to local rules: `detectIntent` (greeting / bookings / help); for booking questions, `LOGIN_TEXT` if not logged in, else `getBookings()` + `buildBookingReply` (filters by `#id`, status, destination/title, "next/upcoming").
3. **Admin** (`admin` prop): title "Admin Assistant", calls `/admin/chat`; if that request fails, shows `ADMIN_UNAVAILABLE_TEXT` + `summarizeStats(await getStats())`.

### 2.6 Backoffice (`pages/Admin.tsx`)

Tabs: **Dashboard** (stats cards), **Packages** (table + add/edit dialog + delete), **Bookings** (status select), **Users** (make admin), **Messages** (read-only list).

### 2.7 Frontend internals: how it works

#### Stack and conventions
- **React 19 + TypeScript**, bundled/served by **Vite** (dev server on port 3000, `vite.config.ts`). **React Router** (`BrowserRouter`) for navigation, **MUI** for UI, **Vitest** for tests.
- **No global state library** (no Redux/Context). Each component keeps its own state with `useState`/`useEffect`/`useMemo`; the only shared state is the JWT in `localStorage` (`access_token`). "Am I logged in?" is simply `isAuthenticated()` = token exists.
- **Data flow:** page/component → `services/*.ts` (`fetch`) → FastAPI. Services map snake_case JSON to camelCase TS types, so components never see backend field names (except the admin pages, which use the `admin.ts` types as-is).
- Errors are thrown by services and caught in components (`.catch(console.error)` or shown in an `Alert`/text).

#### Bootstrap (`main.tsx`, `theme.ts`)
`main.tsx` renders `<StrictMode><ThemeProvider theme={theme}><CssBaseline/><App/>`. `theme.ts` (`createTheme`) defines the palette (primary `#4F7396`, background `#FAF7F2`), 12px radius, buttons without upper-casing, and MUI overrides (white AppBar, soft card shadows). `CssBaseline` resets browser styles.

#### Layout and navigation
- **`Layout`** is the parent route element; children render in `<Outlet/>`. It reads the token, and in a `useEffect` (deps: `token`, `pathname`) calls `GET /me`. The result is stored as `{token, isAdmin}`; comparing `admin.token === token` prevents a stale admin flag after logging out/in as another user. If admin and not on `/admin` → `<Navigate to="/admin" replace/>`. The `Chatbot` is rendered here so it appears on **every** page.
- **`Navbar`**: `useMediaQuery(theme.breakpoints.down("md"))` picks the layout: desktop = `AppBar` with `NavLink` buttons (the `.active` class highlights the current route; `end` on `/` so Home isn't always active); mobile = hamburger + `Drawer`. Calling `useLocation()` re-renders the bar on every navigation, so the Login/Logout button follows the token. `handleLogout` = `logout()` + `navigate("/login")`. For admins it renders only "Backoffice" + Logout. (`Header.tsx` is an older plain-HTML header, not used by `Layout`.)
- **`Footer`**: static links, hidden for admins.
- **Guards**: see 2.3. `ProtectedRoute` is synchronous (token check only); `AdminRoute` is asynchronous (`loading` → spinner, `allowed`, `denied`). Note: the real security is on the server (403 for non-admins); the client guards are UX only.

#### Home page (`pages/Home.tsx`)
Holds two states: `allPackages` and `filters {destination, minPrice, maxPrice}`.
1. `PackageCard` loads packages and reports them upward through `onLoaded` → `allPackages`.
2. `useMemo` derives the sorted unique **destinations** and **priceBounds** (min/max rounded to multiples of 50) for the filter bar; `resultCount` is computed with the same predicate as the list.
3. `PopularDestinations` (calls `GET /destinations/popular` on mount; renders nothing if empty) toggles `filters.destination` on click (click again to clear).
4. `PackageFilterBar` is a controlled component: destination `TextField select` + range `Slider` (step 50). A slider handle at its bound is stored as `null` (= no limit). "Reset" restores `NO_FILTERS`.
5. `PackageCard` applies `filters` to the list it renders (client-side filtering; no extra requests).

#### `PackageCard` (list + actions)
- On mount: `getPackages()`; if logged in, also `getBookedPackageIds()` and `getFavorites()`. It merges them: each package gets `isFavorite`, and `bookedIds` disables the button ("Booked"). Sold out (`availableSeats <= 0`) also disables it.
- Favorite heart: not logged in → `navigate("/login")`; else `addFavorite`/`removeFavorite`, then the local list is updated optimistically **after** the call succeeds.
- "Book Now": not logged in → `/login`; else `setBookingPackage(pkg)` which opens `BookingDialog`.
- Image/title/Details → `/packages/:id`.

#### `BookingDialog`
Opens on `open=true`: `useEffect` calls `getCurrentUser()` to fill the read-only name (token invalid → `logout()` + `/login`). The people count is clamped (`Math.max(1, Number(value))`). Confirm → `createBooking` (`POST /bookings`); success → close and `navigate("/bookings")`; error containing `409` → "You have already booked this package.", otherwise a generic message (the status code is in the thrown message `HTTP error! Status: 409`).

#### `PackageDetails` (`/packages/:id`)
`useParams` gets `id`; `getPackage(id)` (404 → `notFound` screen). When logged in it also loads booked ids and favorites (each `.catch` falls back to empty so one failure doesn't break the page). Computes the end date from `startDate` + the integer in `duration` (e.g. "7 days" → `parseInt`), parsing `YYYY-MM-DD` manually to avoid timezone shifts. `ImageCarousel` shows `pkg.images`: its `index` state, prev/next with modulo wrap, dots and thumbnails; the index is clamped if the image list shrinks.

#### Auth pages
- **Login**: controlled inputs + show/hide password. `login()` → `localStorage.setItem("access_token", …)` → `getCurrentUser()` → `navigate("/admin")` for admins, `"/"` otherwise. Failures are only logged to the console (no error message shown yet).
- **Register**: controlled inputs, `registerUser()` → on success `navigate("/login")`; failures only logged.

#### Customer pages (all behind `ProtectedRoute`)
- **Booking (`/bookings`, component `MyBookings`)**: `getBookings()` on mount with a `loading` flag; each card shows dates computed by `tripDates()` (start + `duration` days − 1) and a status chip colour (`statusColor`). Empty state links to Home.
- **Calendar**: `month` state (first day of the visible month). `tripRange(b)` converts a booking to `{start,end}` dates; `eventsByDay` (`useMemo`) maps `YYYY-MM-DD` keys → bookings covering that day; `cells` (`useMemo`) builds a Monday-first grid (`offset = (getDay()+6)%7`, padded to full weeks); `shiftMonth(±1)` changes month; an "Upcoming" list shows bookings whose end date ≥ today, sorted by start.
- **Favorites**: loads `getFavorites()` + `getBookedPackageIds()`; remove = `removeFavorite` then filters the item from local state; it can also open `BookingDialog`.
- **Contact** (public): state machine `idle | sending | success | error`; the `touched` flag shows validation errors only after the first submit; checks name/message non-empty and email regex before `sendContactMessage`.
- **About**: static content.

#### Backoffice (`pages/Admin.tsx` + `pages/admin/*`)
`Admin` keeps `tab` index and renders the selected tab element. Each tab uses **`useLoad(loader)`** which returns `{data, error, reload, setError}`: it runs `loader()` on mount (`useEffect(reload, [reload])`), stores the data or `error.message`.
- **AdminDashboard**: `getStats` → 8 stat cards (revenue formatted with `toLocaleString`).
- **AdminPackages**: `useLoad(getPackages)`; `editing` state `{id|null, form}` drives one Dialog for add (`id=null`) and edit. Form values are strings; `save` converts `price`/`available_seats` with `Number()` and calls `createPackage` or `updatePackage`, then `reload()`. `remove` asks `window.confirm`, calls `deletePackage`, reloads. Backend errors (e.g. 422/403) appear in the `Alert` via `setError`.
- **AdminBookings**: table with a status `Select`; change → `setBookingStatus` then `reload()` (so seat changes and errors such as "Not enough available seats" are reflected/shown).
- **AdminUsers**: "Make admin"/"Remove admin" → `setUserAdmin`, reload; the backend error for self-demotion is displayed.
- **AdminMessages**: read-only list.

#### Chatbot component (`components/Chatbot.tsx`)
State: `open`, `messages` (`{from:"user"|"bot", text}`), `input`, `busy`; a `ref` + `scrollIntoView` keeps the newest message visible. `send()` trims the input, appends the user message, sets `busy`, awaits `reply(text, previous)`, appends the answers. `reply()` converts messages into `{role, content}` history, calls `askAssistant(history, admin)`, and on any error uses `fallbackReply` (see 2.5). A floating button toggles the panel (`position: fixed`, `zIndex 1300`); the greeting differs for admin (`ADMIN_GREETING_TEXT`).

#### Types (`types/`)
`Package` (camelCase, `id` is a string, `isFavorite`, `images`), `BookingRequest/BookingResponse`, `UserRegisterRequest/UserResponse (isAdmin?)/LoginRequest/LoginResponse`.

#### Typical request lifecycle (example: opening Favorites)
`Favorites` mounts → `useEffect` → `getFavorites()` → `fetch(GET /favorites, headers: Authorization Bearer <token>)` → FastAPI `get_current_user_id` validates the JWT → SQL join → JSON → `mapPackage` per item → `setFavorites` → React re-renders cards. If the token expired the API returns 401, the service throws, and the page logs the error (the user can log in again).

---

## 3. End-to-end examples

**Booking a trip:** `PackageCard` → `BookingDialog` → `createBooking` → `POST /bookings` (Bearer token) → server checks package, duplicate, seats → seats decremented, booking `pending` → admin sees it in Backoffice → Bookings and may `PATCH` it to `confirmed`/`cancelled` (cancel returns the seats).

**Admin login:** `POST /login` → token saved → `GET /me` returns `is_admin: true` → `Login` navigates to `/admin`; `Layout` keeps the admin on `/admin`.

---

## 4. Tests

- Backend: `cd BE && venv/bin/python -m pytest tests -q` (79 tests, ~96% coverage with `--cov=.`; `conftest.py` overrides `get_db` with in-memory SQLite and provides `client`, `auth_headers`, `admin_headers`, `make_package`).
- Frontend: `cd FE && npx vitest run` (Vitest + jsdom + Testing Library; `fetch` is mocked).

## 5. Known notes

- `security.py` prints `SECRET_KEY`/`ALGORITHM` to the console at import; remove those `print`s for production.
- `/chat` is open to anonymous users and each call may cost LLM tokens; add rate limiting before exposing it publicly.
- `GET /bookings/{id}`, `GET /users`, `GET /users/{id}` exist but are not used by the frontend.
- The API URL is hard-coded as `http://localhost:8080` in each service file; CORS allows only `http://localhost:3000`.

# Travel Agency Project

A travel booking site: React + TypeScript + MUI frontend (`FE/`) and a FastAPI + SQLite backend (`BE/`), with an LLM-powered chat assistant that answers questions about the logged-in user's bookings.

## Running the project

### Backend (port 8080)

Use the project's virtual environment (the system `python3` does not have the dependencies):

```bash
cd BE
source venv/bin/activate
python -m uvicorn main:app --reload --port 8080
```

If the venv is broken, recreate it:

```bash
python3 -m venv venv && source venv/bin/activate
pip install fastapi uvicorn sqlalchemy "passlib[bcrypt]" "bcrypt==3.2.2" python-jose python-dotenv httpx
```

`BE/.env` must define `SECRET_KEY`, `ALGORITHM` and `ACCESS_TOKEN_EXPIRE_MINUTES`.

### Frontend (port 3000)

```bash
cd FE
npm install
npm run dev
```

## Tests

| Part | Command | Tooling |
|------|---------|---------|
| Backend | `cd BE && venv/bin/python -m pytest tests` | pytest, httpx, in-memory SQLite (`travel.db` is not touched) |
| Frontend | `cd FE && npm test` | Vitest, jsdom, Testing Library |

Coverage:
- **Backend:** password hashing and JWT tokens, schema validation, all API endpoints (packages, auth, bookings, favorites, contact, popular destinations, chat).
- **Frontend:** service modules, `ProtectedRoute`, `PackageCard`, chatbot logic and component.

## Admin account & backoffice

Admins get a **Backoffice** link in the navbar (route `/admin`) with five tabs: Dashboard (users, packages, bookings by status, revenue, messages), Packages (add / edit / delete), Bookings (change status), Users (grant / revoke admin) and Messages (contact form submissions).

Create an admin (or promote an existing user) from `BE/`:

```bash
ADMIN_PASSWORD='choose-a-strong-password' venv/bin/python create_admin.py --username admin --email admin@example.com
```

Omit `ADMIN_PASSWORD` to be prompted instead. Existing databases are migrated automatically (an `is_admin` column is added on startup).

The backoffice also has its own **Admin Assistant** chat (bottom-right). `POST /admin/chat` (admin token required) puts statistics, packages, bookings, users and the latest customer messages into the prompt, so the admin can ask things like "which bookings are pending?" or "what is the revenue?". It is read-only, uses the same `LLM_*` settings as the customer chat, and falls back to a stats summary if the LLM is unavailable. Password hashes are never sent to the model, and customer messages are flagged to the model as untrusted text.

Security notes:
- Admin rights are stored in the database and checked on every request (`BE/deps.py::get_admin_user_id`); they cannot be set through `/register`.
- `/admin/*`, `POST/PUT/DELETE /packages`, `GET /users` and `GET /users/{id}` now require an admin token (the last two previously exposed password hashes to anyone).
- Cancelling a booking returns its seats to the package; re-activating it takes them back (and fails if there are not enough).
- An admin cannot remove their own admin rights.

## Chat assistant

A floating chat button appears on every page. It lets a user ask about their own bookings in natural language.

### How it works

```
Browser chat widget ──POST /chat (message history + login token)──▶ FastAPI backend
                                                                       │
              1. read the token → find who the user is (optional)      │
              2. load THAT user's bookings from the database           │
              3. build a prompt: instructions + bookings + chat history│
              4. call the LLM API ─────────────────────────────────────▶ LLM provider
◀──────────────── { "reply": "..." } ◀─────────────────────────────────┘
```

- **API key stays on the server.** The browser never sees it. `BE/llm.py` makes the call to the LLM provider.
- **Bookings are inserted into the prompt.** Each request carries a system prompt telling the model to answer only from the supplied booking data and not to invent anything. The user's bookings follow as a plain-text list, and the model replies in natural language.
- **Per-user privacy.** The user is identified from their login token, and only that user's bookings are sent to the model. Anonymous users get no booking data; the model is told to ask them to log in.
- **Memory.** The frontend sends the last 10 messages with each request so follow-up questions work. The backend caps history at 20 messages and 1000 characters per message.
- **Fallback.** If `/chat` returns 503 (no key configured) or 502 (provider error), the frontend falls back to a rule-based bot (`FE/src/services/chatbot.ts`) that understands phrases such as "show my bookings", "my booking to Paris", "pending bookings", "booking #3" and "next trip". The chat never breaks.

### Enabling the LLM

Add to `BE/.env` and restart the backend:

```
LLM_API_KEY=your-key
LLM_MODEL=gpt-4o-mini                      # optional
LLM_BASE_URL=https://api.openai.com/v1     # optional
```

The backend uses the OpenAI-style `/chat/completions` format. Other compatible providers (Azure OpenAI, Groq, OpenRouter, a local Ollama) work by changing `LLM_BASE_URL` and `LLM_MODEL`.

> Each chat message is a billable LLM call, and `/chat` is open to anonymous users. Add rate limiting before deploying.

### Relevant files

| File | Purpose |
|------|---------|
| `BE/llm.py` | Prompt building and LLM API call |
| `BE/schemas/chat.py` | `/chat` request/response validation |
| `BE/main.py` | `POST /chat` endpoint |
| `FE/src/components/Chatbot.tsx` | Floating chat UI (mounted in `Layout.tsx`) |
| `FE/src/services/chatbot.ts` | `/chat` client and rule-based fallback |
# Tourist-App

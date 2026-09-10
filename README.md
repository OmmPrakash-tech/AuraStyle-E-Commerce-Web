# AuraStyle

A React + Flask fashion store with PostgreSQL persistence, account management, catalog search, a persistent shopping bag, cash-on-delivery checkout, order tracking, protected administration and optional local Qwen3 styling.

## Architecture

Browser → React 19 / Zustand → same-origin Express proxy → Flask / SQLAlchemy → PostgreSQL.
The Flask stylist retrieves in-stock catalog records and optionally asks Ollama `qwen3:8b` to select IDs. Names, prices, availability and product links are rendered from database records, never model prose. The store works without Ollama, CLIP, FAISS or a paid AI API.

Tailwind 4, Motion, TypeScript and Vite preserve AuraStyle's existing visual identity. Hash routes (`/#shop`, `/#details/1`, `/#profile`, `/#checkout`, `/#admin`, `/#stylist`) support reloads and browser navigation.

## Requirements

- Node.js 22.12+ (verified with Node 24), npm, Python 3.12+ (verified with Python 3.14).
- PostgreSQL for deployment; SQLite is available for local development and tests.
- Optional Ollama and `qwen3:8b`.
- Production: HTTPS reverse proxy, persistent database/uploads, Redis for shared request limits, a private encryption key, SMTP provider and supervised mail worker.

## Local setup

### Backend: Windows PowerShell

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
# Edit .env with your own database connection before continuing.
.\.venv\Scripts\python.exe -m flask --app app:create_app db-upgrade
.\.venv\Scripts\python.exe app.py
```

On macOS/Linux use `python3 -m venv .venv`, `source .venv/bin/activate`, then `python` for the same commands. Create the PostgreSQL database first (`CREATE DATABASE aurastyle;`). DATABASE_URL takes precedence over legacy DB_USER, DB_PASSWORD, DB_HOST, DB_PORT and DB_NAME. URL-encode credentials in DATABASE_URL or use individual DB_* fields. Without DATABASE_URL and DB_NAME, SQLite is created under `backend/instance/`. Existing local .env files are not overwritten.

The explicit `db-upgrade` command is additive and repeatable. It retains existing products, converts prices to fixed-precision decimals and adds commerce tables. It saves a private product snapshot in `backend/backups/`; this is not a full database backup. Take a full PostgreSQL backup before deploying a migration. Existing products start with **zero stock**, because the original schema had no inventory. Enter actual stock through admin before accepting orders. Missing images display a labeled fallback; upload actual photos through admin.

### Frontend: separate terminal

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:3000. Express forwards `/api/*` and `/uploads/*` to Flask at BACKEND_URL (default http://127.0.0.1:5000). The browser never connects directly to PostgreSQL or Ollama. Use the same hostname throughout a browser session; localhost and 127.0.0.1 have separate cookies.

## Authentication and admin

Register through the account icon. Passwords require 12–128 characters and use Werkzeug scrypt hashing. An opaque HttpOnly, SameSite cookie identifies a database-backed session with seven-day expiry. Tokens are hashed in the database; CSRF tokens stay in frontend memory. Sign-out revokes the session. Changing a password revokes other sessions. Clients cannot choose their role.

Create an administrator from a trusted terminal:

```powershell
cd backend
.\.venv\Scripts\python.exe -m flask --app app:create_app create-admin
```

Email, name and a hidden password are prompted; no default store credentials exist. Sign in and choose **Manage store** from your account. Admin supports product creation/editing/archiving, image upload, stock, order fulfillment, actual dashboard totals and customer account enable/disable. Categories are catalog values managed in the product editor. Version checks reject stale product edits; archives retain order history.

## Store behavior

- Search, dynamic categories, price range, stock filter, sorting and server pagination.
- Device-local cart and wishlist persistence; server revalidation of every checkout line.
- Size/color validation. Inventory is shared at product level, not separate by variant.
- INR currency; ₹99 shipping below ₹3,000, free from ₹3,000; delivery within India.
- Cash on delivery only. No simulated card payment. Orders become paid on confirmed delivery.
- Atomic stock reservation and order creation, immutable purchased-item snapshots, and idempotent checkout retries.
- Order statuses: placed → processing → shipped → delivered. Admin cancellation is available before shipping and restores stock once.
- One product review per customer, available only after delivery of that product.
- Profile names, password changes, encrypted saved addresses, email verification and email-link password recovery. Changing the login email is not currently supported.

## Ollama + Qwen3 8B

Install Ollama from https://ollama.com, then:

```sh
ollama pull qwen3:8b
ollama serve
```

Do not launch a second server if the desktop service is already running. In backend/.env:

```dotenv
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:8b
OLLAMA_TIMEOUT=45
```

Ask the AI Stylist for an occasion, color or budget. The backend filters in-stock catalog records, ranks a bounded candidate set, and supplies real product context. Qwen returns structured IDs. Malformed responses, unknown IDs, service errors and timeouts cause a clearly identified catalog fallback. All factual output comes from the database; selected recommendations fit the stated combined budget. Empty stock returns an honest no-match response. Requests are independent: include your preferences in each question. No customer/order data is sent to the model.

Ollama is optional in production. Keep its API private; do not expose port 11434 to browsers. The original optional CLIP/FAISS utilities remain separate offline tools; install requirements-visual.txt and run `python build_index.py`. The fake voice/image search controls and synthetic 3D product claims are not advertised as working features. No real 3D assets were supplied.

## Email verification and password recovery

Registration creates an unverified account. Customers can browse, manage their profile and save a cart, but must verify their email before ordering. Admins provisioned with the local CLI are trusted bootstrap accounts. Existing customer accounts need verification after the migration. Login displays a **Forgot password?** option; the account page offers verification resend and status refresh.

1. In `backend/.env`, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURITY`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `MAIL_FROM` using your provider's settings. Use `starttls` with port 587 or `ssl` with port 465 as directed by your provider. Use a provider-issued SMTP/app password rather than a regular account password where required. Never share credentials in chat or commit them.
2. Set `PUBLIC_APP_URL` to the frontend origin (for example `https://shop.example.com`) and include it in `ALLOWED_ORIGINS`. Production enforces HTTPS links and encrypted SMTP transport. Do not use the backend URL here.
3. Restart the API after changing `.env`. Run the mail worker in another terminal and supervise it alongside the API:

```powershell
cd backend
.\.venv\Scripts\python.exe -m flask --app app:create_app mail-worker
# Or process one batch / inspect aggregate delivery state:
.\.venv\Scripts\python.exe -m flask --app app:create_app mail-worker --once
.\.venv\Scripts\python.exe -m flask --app app:create_app mail-status
```

Email requests use a durable encrypted database outbox. API responses say **queued**, not delivered. The worker retries connection/authentication failures with backoff, drops expired links, removes message content after acceptance or terminal failure, and retains aggregate records for seven days. SMTP acceptance cannot guarantee inbox delivery; check the provider's delivery/bounce records, verified sender domain and spam folder. Run only one worker on SQLite; PostgreSQL supports multiple workers using row locks. Delivery is at least once: a process crash immediately after SMTP acceptance may deliver the same single-use link twice.

Verification links expire after 24 hours; reset links after 30 minutes. Tokens are random, hashed for validation, consumed atomically, and never returned by production APIs. Link secrets use the browser fragment and are removed from the address bar when opened. An explicit button avoids consumption by email scanners. Reopen the email link after refreshing the confirmation page. Resetting passwords invalidates all sessions and outstanding reset links, verifies email ownership, and sends a change notification. Password changes also invalidate recovery tokens. Responses to reset requests do not disclose whether an account exists. Rate limits and per-account cooldowns limit email flooding.

When SMTP is unconfigured, registration/login and catalog browsing still work, but email requests return a clear service-unavailable error and unverified accounts cannot checkout. Enter real provider settings to enable delivery. There is no production endpoint exposing emails or tokens. Browser tests have a private mailbox endpoint only in their isolated fixture process.

For Docker, enter the same settings in the **root** `.env`, then run `docker compose --profile mail up -d` after the database migration. The mail profile is optional until SMTP is configured. For a development-only SMTP inbox, `SMTP_SECURITY=none` may be used with a local capture server; this mode is rejected in production.

## Private data encryption

Passwords use salted **scrypt hashes**; they are never reversibly encrypted. Session and email-validation tokens use SHA-256 hashes. Saved address payloads, order shipping-address snapshots and queued email contents use authenticated **Fernet encryption** at rest. Names and login email addresses in the users table remain plaintext for account lookup; database storage encryption and access controls remain the deployment operator's responsibility. This is field encryption, not whole-database encryption.

Set `DATA_ENCRYPTION_KEYS` to one Fernet key in production. Generate a key locally with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"` and save it privately in `.env` or a secret manager. Never commit its output. When the setting is empty in development, the app securely generates and reuses `backend/instance/encryption.key`; back up this ignored file separately from your database. Docker requires an explicit key shared by API, migration and worker processes. Losing all applicable keys makes encrypted customer data unreadable.

Run `flask --app app:create_app db-upgrade` before starting the new version. It adds email tables/verification fields and encrypts legacy private records without deleting customer data. Back up the database and keys before migrations. Legacy database backups can still contain plaintext and require private encrypted storage and an appropriate retention policy.

For rotation, put `new-key,old-key` in `DATA_ENCRYPTION_KEYS`, restart all processes, then run `flask --app app:create_app encrypt-private-data`. After verifying reads and backup restores, remove the old key from active configuration and restart again. Retain old keys securely for backups that require them. Do not remove the old key before re-encryption completes.

The design follows [OWASP password recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) and [Fernet's authenticated encryption/key rotation documentation](https://cryptography.io/en/latest/fernet/).

## Expanded sample catalog

`backend/data/catalog.json` supplies **24 curated sample products across nine categories**, including apparel, shoes, bags and accessories. It contains prices in INR, stock, size/color options, materials, season, descriptions and HTTPS photographs. These are explicit sample inventory records; photographs are illustrative stock photography. No ratings, reviews, customers or orders are fabricated. Before selling publicly, replace samples with accurate merchandise, licensed product photography and verified stock/specifications.

```powershell
cd backend
.\.venv\Scripts\python.exe -m flask --app app:create_app db-upgrade
.\.venv\Scripts\python.exe -m flask --app app:create_app seed-catalog
```

The importer uses stable catalog keys, is safe to repeat, and preserves original products and later admin changes. It never automatically seeds production at startup. Added records are managed through the existing admin interface, and the AI assistant reads them from the real database.

## Environment variables

| Scope | Variables | Purpose |
| --- | --- | --- |
| Backend | DATABASE_URL | SQLAlchemy URL, overrides DB_* |
| Backend | DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME | Legacy PostgreSQL configuration |
| Backend | APP_ENV | development or production |
| Backend | DATA_ENCRYPTION_KEYS | Private comma-separated Fernet keys; required in production |
| Backend | PUBLIC_APP_URL | Frontend origin used in email links |
| Backend | SMTP_HOST, SMTP_PORT | SMTP server and port (587 default) |
| Backend | SMTP_SECURITY | starttls (default), ssl, or development-only none |
| Backend | SMTP_USERNAME, SMTP_PASSWORD, MAIL_FROM | SMTP credentials and sender email |
| Backend | ALLOWED_ORIGINS | Exact comma-separated frontend origins |
| Backend | RATELIMIT_STORAGE_URI | memory:// locally; Redis in production |
| Backend | OLLAMA_ENABLED | Optional AI switch |
| Backend | OLLAMA_BASE_URL, OLLAMA_MODEL, OLLAMA_TIMEOUT | Private model connection and timeout |
| Frontend server | BACKEND_URL | Flask service URL |
| Frontend server | PORT, HOST | Listener, defaults 3000 / 127.0.0.1 |
| Frontend server | NODE_ENV | production serves dist/client |
| Both servers | TRUST_PROXY_HOPS | Number of trusted incoming proxies (default 0) |
| Development | DISABLE_HMR | Optional Vite HMR switch |
| Tests | TEST_PYTHON | Override Python executable for browser tests |
| Tests | RUN_POSTGRES_TESTS, RUN_OLLAMA_TESTS | Set to 1 for optional integrations |

The legacy SECRET_KEY setting is not used by the new opaque-session authentication. No application credential belongs in a VITE_* variable. Root .env.example configures Docker Compose; backend/ and frontend/ examples configure their respective local processes.

## Verification

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q
.\.venv\Scripts\python.exe -m pip_audit -r requirements.txt
# Optional PostgreSQL and live Ollama integration checks:
$env:RUN_POSTGRES_TESTS='1'
$env:RUN_OLLAMA_TESTS='1'
.\.venv\Scripts\python.exe -m pytest tests -q

cd ../frontend
npm run lint
npm run build
npm audit
npm test
```

Backend tests use temporary SQLite databases by default. PostgreSQL tests require CREATE SCHEMA permission and create/remove an isolated `aurastyle_test_*` schema, never public store records. Live AI tests require qwen3:8b. Browser tests use isolated backend/frontend servers on ports 5101/3101, test-only credentials and test catalog records. They cover registration, email verification, password recovery, login, catalog, cart persistence, checkout, order history, admin fulfillment and product management, wishlist, AI fallback, error states and viewport widths 375/768/1024/1440. Build before running browser tests. Windows uses installed Microsoft Edge; other platforms can install bundled Chromium with `npx playwright install chromium`.

## Production

```powershell
cd frontend
npm ci
npm run lint
npm run build
$env:NODE_ENV='production'
npm start
# Separate backend process, after migration:
cd ../backend
.\.venv\Scripts\waitress-serve.exe --listen=127.0.0.1:5000 --threads=8 --call app:create_app
```

Set APP_ENV=production, ALLOWED_ORIGINS and PUBLIC_APP_URL to the real HTTPS origin, RATELIMIT_STORAGE_URI to Redis, DATA_ENCRYPTION_KEYS to a private key, and SMTP settings to your provider. Supervise the mail worker as well as both web processes. Terminate TLS at a trusted reverse proxy in front of port 3000. Keep backend/database/Redis/Ollama private. Set backend TRUST_PROXY_HOPS=1 to trust only the private Express proxy; set frontend TRUST_PROXY_HOPS=1 when exactly one trusted HTTPS proxy precedes it. This preserves per-client request limits. Never trust forwarded headers on a publicly reachable backend. Persist database and upload storage, supervise processes, monitor `/api/health` and schedule backups with restore drills. CSP and standard security headers are set. API responses are not cached; hashed static assets use long-lived caching.

### Docker Compose

```sh
cp .env.example .env
# Set a unique DB_PASSWORD, DATA_ENCRYPTION_KEYS, and deployment-specific origins/environment.
docker compose build
docker compose up -d db redis
docker compose run --rm backend flask --app app:create_app db-upgrade
docker compose run --rm backend flask --app app:create_app create-admin
docker compose up -d
```

Compose creates a separate PostgreSQL volume; it does not import your local store. Restore database backups and copy product uploads when moving environments. The optional host Ollama URL works in Docker Desktop; Linux may need a host-gateway mapping or internal Ollama service. Container execution must be checked in the deployment environment if Docker is unavailable locally.

## Troubleshooting and boundaries

- 502: start Flask/check BACKEND_URL. 503: check PostgreSQL and run db-upgrade.
- 403 writes: verify the origin and refresh/sign in again.
- Empty catalog: add real inventory through admin; production is never silently seeded.
- Out-of-stock existing products: enter verified stock counts.
- Missing images: upload actual photos. Two original local products had no image records.
- AI fallback: check `ollama list`, service reachability, RAM and timeout (cold starts may be slow).
- Verification and password reset are implemented; configure SMTP and run the mail worker for delivery. Carrier integration, tax invoices, returns/refunds and online payment gateways remain outside this implementation.
- No deployment or GitHub push is performed by these local changes.

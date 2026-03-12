# CorePass Authenticator Widget

Reference implementation for **CorePass** QR login and `/passkey/data` verification.  
Use this to integrate CorePass into your own app or as a starting point for your own SDK.

- **QR login:** Backend creates a session and a `corepass:login?...` URI → frontend shows it as QR → CorePass app scans and POSTs to callback URL → frontend polls the session and redirects on success.
- **Passkey endpoint:** `POST /corepass/passkey-data` with Ed448 signature verification (canonical JSON, CoreID / `X-Public-Key`, timestamp window).

Everything is intentionally **simple and explicit** – Node.js + Express, no frameworks.

---

## 1. Use cases

- **Exchanges / dApps** that want a “Login with CorePass” button.
- **Backends** that want to verify **KYC / passkey data** from CorePass before creating or upgrading a user.
- **SDK authors** who need a concrete, working reference for:
  - QR login flow (session + QR + callback + polling)
  - `/passkey/data`-style Ed448 signature verification.

This is **not** a production-ready auth system – it is a **reference implementation**.

---

## 2. Architecture overview

- **Backend (`src/server.js`):**
  - Express app with JSON parsing and simple request logging.
  - Uses `createCorePassClient` for session creation and tracking.
  - Exposes:
    - `POST /auth/corepass/session` – create login session + `corepass:login` URI
    - `POST /auth/corepass/callback` – CorePass callback after QR scan
    - `GET /auth/corepass/session/:id` – polling endpoint for the frontend
    - `POST /corepass/passkey-data` – cryptographically verified passkey/KYC endpoint

- **CorePass client (`src/corepass-auth-server.js`):**
  - Builds `corepass:login?sess=...&conn=...&type=callback`.
  - Stores sessions in memory (`pending` → `authenticated`).
  - Simple JSON audit logger to stdout.

- **Passkey module (`src/corepass-passkey.js`):**
  - Canonicalizes JSON (recursive key sorting).
  - Derives Ed448 public key from CoreID or `X-Public-Key` header.
  - Verifies signatures with `@noble/curves/ed448`.
  - Checks timestamp against a 10‑minute window.

- **Frontend (`src/public/index.html` + `success.html`):**
  - Plain HTML + JS.
  - Uses public QR image API: `https://api.qrserver.com/v1/create-qr-code/`.
  - Polls `GET /auth/corepass/session/:id` every 2s, redirects to `success.html` on success.

---

## 3. Endpoints

Base URL: whatever you set in `APP_BASE_URL` (for mobile tests) or `http://localhost:3000` (default).

### 3.1 QR login

#### `POST /auth/corepass/session`

Creates a new login session.

**Response:**

```json
{
  "sessionId": "…",
  "loginUri": "corepass:login?sess=...&conn=...&type=callback"
}

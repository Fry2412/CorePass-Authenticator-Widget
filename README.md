# CorePass Authenticator Widget

Reference implementation for **CorePass** QR login and `/passkey/data` verification. Use this to integrate CorePass into your own app.

- **QR login:** Create session → show QR → CorePass app scans and POSTs to callback → frontend polls and redirects.
- **Passkey endpoint:** `POST /corepass/passkey-data` with Ed448 signature verification.

## Run

```bash
npm install
npm start
```

Set `APP_BASE_URL` to your public URL when testing with the CorePass app (e.g. ngrok or a deployed URL). Use `APP_PORT` or `PORT` for the server port (default 3000).

## Env

- `APP_BASE_URL` – Public base URL (required for QR login from mobile).
- `APP_PORT` / `PORT` – Server port.

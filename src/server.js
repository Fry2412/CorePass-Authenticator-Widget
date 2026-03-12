const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const { createCorePassClient, ConsoleAuditLogger } = require("./corepass-auth-server");
const { handlePasskeyData } = require("./corepass-passkey");

dotenv.config();

const app = express();
const port = process.env.APP_PORT
  ? Number(process.env.APP_PORT)
  : process.env.PORT
  ? Number(process.env.PORT)
  : 3000;
const appBaseUrl = process.env.APP_BASE_URL || `http://localhost:${port}`;

app.use(express.json());
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

const corePassClient = createCorePassClient(
  { appBaseUrl, callbackPath: "/auth/corepass/callback" },
  new ConsoleAuditLogger()
);

app.post("/auth/corepass/session", (req, res) => {
  const { sessionId, loginUri } = corePassClient.createLoginSession();
  return res.json({ sessionId, loginUri });
});

app.post("/auth/corepass/callback", async (req, res) => {
  try {
    const result = await corePassClient.completeLoginFromCallback(req.body, req.headers);
    return res.json({ ok: true, user: result.user });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : "Unknown error"
    });
  }
});

app.post("/corepass/passkey-data", handlePasskeyData);

app.get("/auth/corepass/session/:id", (req, res) => {
  const session = corePassClient.getSession(req.params.id);
  if (!session) return res.status(404).json({ error: "Unknown session" });
  return res.json(session);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(express.static(path.join(__dirname, "public")));

app.listen(port, "0.0.0.0", () => {
  console.log(`CorePass Authenticator listening on ${appBaseUrl}`);
});

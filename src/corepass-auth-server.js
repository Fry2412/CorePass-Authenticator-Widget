const crypto = require("crypto");

class ConsoleAuditLogger {
  async log(event) {
    const { userId, ip, userAgent, timestamp, result, reason } = event;
    console.log(
      JSON.stringify({
        type: "corepass_login",
        userId,
        ip,
        userAgent,
        timestamp: timestamp.toISOString(),
        result,
        reason
      })
    );
  }
}

const sessions = new Map();

function generateSessionId() {
  return crypto.randomBytes(16).toString("hex");
}

function createCorePassClient(config, auditLogger) {
  const logger = auditLogger || new ConsoleAuditLogger();
  const callbackPath = config.callbackPath || "/auth/corepass/callback";
  const baseUrl = config.appBaseUrl.replace(/\/+$/, "");

  function buildCallbackUrl() {
    return `${baseUrl}${callbackPath}`;
  }

  function createLoginSession() {
    const sessionId = generateSessionId();
    const callbackUrl = buildCallbackUrl();

    const loginUri = `corepass:login?` +
      `sess=${encodeURIComponent(sessionId)}` +
      `&conn=${encodeURIComponent(callbackUrl)}` +
      `&type=callback`;

    const record = {
      id: sessionId,
      status: "pending",
      createdAt: new Date()
    };
    sessions.set(sessionId, record);

    return { sessionId, loginUri };
  }

  async function completeLoginFromCallback(body, headers) {
    const { signature, session, coreID } = body;
    const record = sessions.get(session);

    if (!record) {
      await auditLoginFromHeaders(headers, "failure", "unknown", "Unknown session");
      throw new Error("Unknown CorePass session");
    }

    if (!signature || !session || !coreID) {
      await auditLoginFromHeaders(headers, "failure", coreID || "unknown", "Missing signature/session/coreID");
      throw new Error("Invalid CorePass payload");
    }

    record.status = "authenticated";
    record.coreId = coreID;
    record.signature = signature;

    const user = { id: coreID };

    await auditLoginFromHeaders(headers, "success", user.id);

    return { user };
  }

  function getSession(sessionId) {
    const record = sessions.get(sessionId);
    if (!record) return undefined;

    const info = {
      id: record.id,
      status: record.status
    };

    if (record.status === "authenticated" && record.coreId) {
      info.user = { id: record.coreId };
    }

    return info;
  }

  async function auditLoginFromHeaders(headers, result, userId, reason) {
    const ipHeader = headers["x-forwarded-for"] || headers["x-real-ip"] || "";
    const ip = typeof ipHeader === "string" ? ipHeader.split(",")[0].trim() : "";
    const userAgent = typeof headers["user-agent"] === "string" ? headers["user-agent"] : "";

    await logger.log({
      userId,
      ip,
      userAgent,
      timestamp: new Date(),
      result,
      reason
    });
  }

  return {
    createLoginSession,
    completeLoginFromCallback,
    getSession,
    auditLoginFromHeaders
  };
}

module.exports = {
  createCorePassClient,
  ConsoleAuditLogger
};

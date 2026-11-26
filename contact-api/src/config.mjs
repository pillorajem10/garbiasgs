const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

function readNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  port: readNumber("PORT", 3000),
  isDryRun: process.env.MAIL_DRY_RUN === "1",
  mailTo: process.env.MAIL_TO,
  mailFrom: process.env.MAIL_FROM,
  outbox: {
    directory: process.env.DATA_DIR || "data",
    maxEntries: 500,
  },
  delivery: {
    responseDeadlineMs: readNumber("RESPONSE_DEADLINE_MS", 20 * SECOND_MS),
    firstRetryDelayMs: readNumber("FIRST_RETRY_DELAY_MS", MINUTE_MS),
    maxRetryDelayMs: 30 * MINUTE_MS,
    retryScanIntervalMs: readNumber("RETRY_SCAN_INTERVAL_MS", 30 * SECOND_MS),
    mailCheckIntervalMs: readNumber("MAIL_CHECK_INTERVAL_MS", 5 * MINUTE_MS),
    stuckAfterMs: readNumber("STUCK_AFTER_MS", 15 * MINUTE_MS),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: readNumber("SMTP_PORT", 587),
    isSecure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASS,
  },
  rateLimit: {
    maxRequests: readNumber("RATE_LIMIT_MAX", 5),
    windowMs: readNumber("RATE_LIMIT_WINDOW_MINUTES", 60) * MINUTE_MS,
  },
};

export function findMissingSettings() {
  if (config.isDryRun) return [];

  const requiredSettings = {
    MAIL_TO: config.mailTo,
    MAIL_FROM: config.mailFrom,
    SMTP_HOST: config.smtp.host,
    SMTP_USER: config.smtp.user,
    SMTP_PASS: config.smtp.password,
  };

  return Object.entries(requiredSettings)
    .filter(([, value]) => !value)
    .map(([name]) => name);
}

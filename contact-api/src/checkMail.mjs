import { verifyMailServer } from "./mailer.mjs";

try {
  await verifyMailServer();
  console.log("Mail server login OK");
  process.exit(0);
} catch (error) {
  console.error("Mail server login failed:", error.message);
  process.exit(1);
}

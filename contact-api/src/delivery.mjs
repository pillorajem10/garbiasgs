const FAILURES_BEFORE_UNHEALTHY = 2;

export function createDelivery({ outbox, send, verify, timing }) {
  const inFlight = new Map();
  const retryState = new Map();
  const deliveredIds = new Set();
  let consecutiveMailFailures = 0;
  let isRetrying = false;

  function scheduleRetry(id) {
    const attempts = (retryState.get(id)?.attempts ?? 0) + 1;
    const delayMs = Math.min(timing.maxRetryDelayMs, timing.firstRetryDelayMs * 2 ** (attempts - 1));
    retryState.set(id, { attempts, nextAttemptAt: Date.now() + delayMs });
    return attempts;
  }

  async function removeDelivered(id) {
    try {
      await outbox.remove(id);
      deliveredIds.delete(id);
    } catch (error) {
      if (error.code === "ENOENT") deliveredIds.delete(id);
      else console.error(`Sent inquiry ${id} but could not remove its saved copy:`, error.message);
    }
  }

  async function attemptDelivery({ id, inquiry }) {
    try {
      await send(inquiry);
    } catch (error) {
      const attempts = scheduleRetry(id);
      console.error(`Could not send inquiry ${id} (attempt ${attempts}), it stays saved:`, error.message);
      return false;
    }

    consecutiveMailFailures = 0;
    retryState.delete(id);
    deliveredIds.add(id);
    await removeDelivered(id);
    return true;
  }

  function deliver(entry) {
    if (!inFlight.has(entry.id)) {
      inFlight.set(
        entry.id,
        attemptDelivery(entry).finally(() => inFlight.delete(entry.id))
      );
    }
    return inFlight.get(entry.id);
  }

  async function submit(inquiry) {
    let entry;
    try {
      entry = await outbox.save(inquiry);
    } catch (error) {
      console.error("Could not save the inquiry, sending it directly:", error.message);
      await send(inquiry);
      return "sent";
    }

    let deadline;
    const timedOut = new Promise((resolve) => {
      deadline = setTimeout(() => resolve(false), timing.responseDeadlineMs);
    });
    const isSent = await Promise.race([deliver(entry), timedOut]);
    clearTimeout(deadline);
    return isSent ? "sent" : "queued";
  }

  async function retryPending() {
    if (isRetrying) return;
    isRetrying = true;
    try {
      for (const entry of await outbox.list()) {
        if (deliveredIds.has(entry.id)) {
          await removeDelivered(entry.id);
          continue;
        }
        const isDue = (retryState.get(entry.id)?.nextAttemptAt ?? 0) <= Date.now();
        if (isDue && !inFlight.has(entry.id)) await deliver(entry);
      }
    } catch (error) {
      console.error("Could not retry saved inquiries:", error.message);
    } finally {
      isRetrying = false;
    }
  }

  async function checkMail() {
    try {
      await verify();
      consecutiveMailFailures = 0;
    } catch (error) {
      consecutiveMailFailures += 1;
      console.error("Mail server check failed:", error.message);
    }
  }

  async function readStatus() {
    let pending = [];
    try {
      pending = (await outbox.list()).filter(({ id }) => !deliveredIds.has(id));
    } catch (error) {
      console.error("Could not read saved inquiries:", error.message);
    }
    const hasStuckInquiry = pending.some(
      ({ createdAt }) => Date.now() - createdAt > timing.stuckAfterMs
    );
    const isMailReachable = consecutiveMailFailures < FAILURES_BEFORE_UNHEALTHY;
    return { isHealthy: isMailReachable && !hasStuckInquiry, pendingCount: pending.length };
  }

  function start() {
    const repeat = (task, intervalMs) => {
      task();
      setInterval(task, intervalMs).unref();
    };
    repeat(retryPending, timing.retryScanIntervalMs);
    repeat(checkMail, timing.mailCheckIntervalMs);
  }

  return { submit, retryPending, checkMail, readStatus, start };
}

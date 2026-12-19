// Ops alerts to Slack (audit item 10): events that signal an attack or an open door
// (fake Stripe webhook signatures, unauthorized cron calls, quota checks failing) used
// to exist only as log lines nobody reads. Without SLACK_WEBHOOK_URL this only logs,
// exactly like before; it never throws, so it can never break the main flow.
// Throttled to one message per key every 5 minutes (suppressed ones are counted and
// reported on the next send) so an attack can't flood the channel or hit Slack's rate
// limit, and the fetch times out in 2s so a hung Slack can't hang the response.

const WINDOW_MS = 5 * 60 * 1000;
const lastSent = new Map<string, { at: number; suppressed: number }>();

export async function alertOps(text: string, key = text): Promise<void> {
  const now = Date.now();
  const prev = lastSent.get(key);
  if (prev && now - prev.at < WINDOW_MS) {
    prev.suppressed++;
    console.error(`[alert] ${text}`);
    return;
  }
  const extra = prev && prev.suppressed > 0 ? ` (+${prev.suppressed} iguais nos últimos 5 min)` : "";
  lastSent.set(key, { at: now, suppressed: 0 });

  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) {
    console.error(`[alert] ${text}${extra}`);
    return;
  }
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: `[aprendeai] ${text}${extra}` }),
    signal: AbortSignal.timeout(2000),
  }).catch(() => {});
}

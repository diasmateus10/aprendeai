// Ops alerts to Slack (audit item 10): events that signal an attack or an open door
// (fake Stripe webhook signatures, unauthorized cron calls, quota checks failing) used
// to exist only as log lines nobody reads. Without SLACK_WEBHOOK_URL this only logs,
// exactly like before; it never throws, so it can never break the main flow.

export async function alertOps(text: string): Promise<void> {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) {
    console.error(`[alert] ${text}`);
    return;
  }
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: `[aprendeai] ${text}` }),
  }).catch(() => {});
}

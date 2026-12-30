const { setTimeout: wait } = require("node:timers/promises");
const day = /per[_ -]?day|daily|\brpd\b|requestsperday/i;
const minute =
  /per[_ -]?minute|\brpm\b|\btpm\b|(?:retry|try again) in [\d.]+s/i;
async function googleRequest(
  request,
  url,
  init,
  { status, workspace, key, delay = wait },
) {
  const signal = init.signal;
  for (let retry = 0; ; retry++) {
    const res = await request(url, init);
    if (res.status !== 429) return res;
    const info = await res
      .clone()
      .json()
      .catch(() => ({}));
    const reason = JSON.stringify(info.error ?? info);
    if (day.test(reason)) {
      if (!workspace?.data.cap) return res;
      const secret = key();
      if (!secret) throw Error("Add a DeepSeek key before using backup AI.");
      const payload = JSON.parse(init.body);
      const settle = workspace.reserve();
      status("Google daily limit reached. Using DeepSeek Flash.");
      const backup = await request(
        "https://api.deepseek.com/chat/completions",
        {
          method: "POST",
          redirect: "error",
          signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + secret,
          },
          body: JSON.stringify({
            model: "deepseek-flash",
            messages: payload.messages,
            tools: payload.tools,
            stream: false,
            thinking: { type: "disabled" },
            max_tokens: 4096,
          }),
        },
      );
      if (!backup.ok)
        throw Error(
          "DeepSeek backup failed (" +
            backup.status +
            "). Check usage and key.",
        );
      const result = await backup.clone().json();
      settle(result.usage);
      return backup;
    }
    if (!minute.test(reason) || retry >= 2) return res;
    const seconds = Number(
      res.headers.get("retry-after") ||
        reason.match(/(?:retryDelay":"|retry in )([\d.]+)s/i)?.[1] ||
        60,
    );
    if (!Number.isFinite(seconds) || seconds > 120 || seconds < 0) return res;
    const ms = Math.max(1000, Math.ceil(seconds * 1000));
    status(
      "Google minute limit. Retrying in " + Math.ceil(ms / 1000) + " seconds.",
    );
    await delay(ms, undefined, { signal });
    signal.throwIfAborted();
  }
}
module.exports = { googleRequest };

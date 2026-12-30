const { endpoint } = require("./local-services");
const { OpenRouterText } = require("./openrouter");
const { Google, OpenAI } = require("./openai");
const { DeepSeek } = require("./deepseek");
const { Vercel, CustomGateway } = require("./vercel");
const { TrustedRouter } = require("./trustedrouter");
const clients = {
  google: Google,
  openai: OpenAI,
  openrouter: OpenRouterText,
  deepseek: DeepSeek,
  vercel: Vercel,
  trustedrouter: TrustedRouter,
};
const modes = [
  "Free Only",
  "Lowest Cost",
  "Balanced",
  "Maximum Quality",
  "Local Only",
  "Custom",
];
const local = new Set(["here", "ollama", "studio"]);
function catalog(models, allowed, free) {
  return Object.entries({ ...models, chatgpt: models.chatgpt || "auto" })
    .filter(
      ([id, model]) =>
        model &&
        (id === "chatgpt" ||
          local.has(id) ||
          ((clients[id] || id === "custom") && allowed(id))),
    )
    .map(([id, model]) => ({
      id,
      model,
      local: local.has(id),
      free:
        local.has(id) ||
        (id === "openrouter" && (free || model.endsWith(":free"))),
      quality: /pro|opus|large|70b|120b|gpt-5|gpt-6/i.test(model)
        ? 3
        : /mini|lite|flash|\b[123]b/i.test(model)
          ? 1
          : 2,
    }));
}
function rank(list, policy, task, history = []) {
  const complex =
    task.length > 900 ||
    /analy[sz]|research|verify|review|compare|plan|code/i.test(task);
  const routes = list.filter(
    (x) =>
      policy.allowed.includes(x.id + "/" + x.model) &&
      (policy.mode !== "Local Only" || x.local) &&
      (policy.mode !== "Free Only" || x.free) &&
      (x.free || policy.paid) &&
      (!policy.pin || x.id === policy.pin),
  );
  const score = (x) => {
    const samples = history
      .filter((y) => y.provider === x.id && y.model === x.model && y.ok)
      .slice(-12);
    const avg = (k) =>
      samples.reduce((s, y) => s + (y[k] || 0), 0) /
      Math.max(1, samples.length);
    const price = x.free ? 0 : avg("cost") || policy.reserve,
      speed = avg("ms") || 4000;
    if (policy.mode === "Custom")
      return -policy.allowed.indexOf(x.id + "/" + x.model);
    if (policy.mode === "Lowest Cost") return -price * 1e5 - speed / 1e5;
    if (policy.mode === "Maximum Quality")
      return x.quality * 100 - speed / 1e5 - price;
    return (
      x.quality * (complex ? 5 : 1) +
      (x.free ? 4 : 0) -
      Math.min(10, speed / 3000) -
      price
    );
  };
  return routes.sort((a, b) => score(b) - score(a));
}
async function subscription(model, messages, signal) {
  signal.throwIfAborted();
  const { Subscription } = require("./codex");
  const result = Promise.withResolvers();
  const client = new Subscription(null, {
    model: model === "auto" ? "" : model,
    workerText: true,
    preferences: messages[0].content,
    arm() {},
    status() {},
    working: () => true,
    cancel() {},
    prepare() {},
    done: (text) =>
      result.resolve({ text: text.slice(0, 12000), tokens: null, cost: null }),
    error: (message) => result.reject(new Error(message)),
  });
  const cancel = () => result.reject(signal.reason);
  signal.addEventListener("abort", cancel, { once: true });
  try {
    client.ask(messages[1].content).catch(result.reject);
    return await result.promise;
  } finally {
    signal.removeEventListener("abort", cancel);
    client.close();
  }
}
async function completion(route, messages, signal, access, request = fetch) {
  const { id, model } = route;
  if (id === "chatgpt") return subscription(model, messages, signal);
  const key = local.has(id) ? null : access.key(id);
  const headers = { "Content-Type": "application/json" };
  if (key) headers.Authorization = "Bearer " + key;
  else if (!local.has(id) && id !== "custom") throw Error("Check the API key");
  let url,
    body = { model, messages, stream: false, max_tokens: 2048 };
  if (id === "here")
    url = (await access.start()).replace(/\/$/, "") + "/v1/chat/completions";
  else if (id === "ollama") {
    url = endpoint(id) + "/api/chat";
    delete body.max_tokens;
    body.options = { num_predict: 2048 };
  } else if (id === "studio") url = endpoint(id) + "/v1/chat/completions";
  else if (id === "custom")
    url = new CustomGateway(key, { baseUrl: access.base() }).endpoint;
  else url = clients[id]?.endpoint;
  if (
    !url ||
    (local.has(id) && !/^http:\/\/(127\.0\.0\.1|localhost):\d+\//.test(url))
  )
    throw new Error("Invalid local endpoint");
  if (id === "openrouter")
    Object.assign(
      body,
      OpenRouterText.prototype.options.call({ model, freeOnly: route.free }),
    );
  if (id === "deepseek") body.thinking = { type: "disabled" };
  if (id === "openai")
    body = { model, input: messages, max_output_tokens: 2048, store: false };
  signal.throwIfAborted();
  const response = await request(url, {
    method: "POST",
    redirect: "error",
    headers,
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const code = response.status;
    const err = new Error("Provider HTTP " + code);
    err.safe = [401, 402, 403, 404, 429].includes(code);
    err.retry = err.safe || code >= 500 || code === 408;
    throw err;
  }
  const data = await response.json();
  const result =
    data.message?.content ??
    data.choices?.[0]?.message?.content ??
    data.output
      ?.flatMap((v) => v.content || [])
      .map((v) => v.text)
      .join("");
  const u = data.usage || {};
  const cost = u.cost ?? u.total_cost ?? u.cost_usd;
  const tokens =
    u.total_tokens ??
    (u.input_tokens ?? u.prompt_tokens ?? data.prompt_eval_count ?? 0) +
      (u.output_tokens ?? u.completion_tokens ?? data.eval_count ?? 0);
  return {
    text: typeof result === "string" ? result.trim().slice(0, 12000) : "",
    tokens: Number.isSafeInteger(tokens) && tokens > 0 ? tokens : null,
    cost: route.free
      ? 0
      : cost != null && cost !== "" && Number.isFinite(+cost) && +cost >= 0
        ? +cost
        : null,
  };
}
module.exports = { modes, catalog, rank, completion };

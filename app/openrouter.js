const ChatCompletions = require("./chat-completions");
const { WhisperGateway } = require("./vercel");
const { routerModels } = require("./providers");
const { serviceError, refusal } = require("./chat-stream");

let cached, pending;
async function catalog(request = fetch, force = false) {
  if (!force && cached && Date.now() - cached.time < 3600000)
    return cached.models;
  if (pending) return pending;
  pending = (async () => {
    const response = await request("https://openrouter.ai/api/v1/models", {
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok)
      throw Error(
        response.status === 429
          ? "OpenRouter rate limit. Try again later."
          : "OpenRouter model list unavailable.",
      );
    const models = routerModels((await response.json()).data);
    if (!models.length) throw Error("OpenRouter model list is empty.");
    cached = { time: Date.now(), models };
    return models;
  })();
  try {
    return await pending;
  } finally {
    pending = null;
  }
}
async function validateKey(key, request = fetch) {
  const response = await request("https://openrouter.ai/api/v1/key", {
    headers: { Authorization: "Bearer " + key },
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok)
    throw Error(
      response.status === 429
        ? "OpenRouter rate limit. Try again later."
        : "OpenRouter key not accepted.",
    );
}

// Short answers matter more than long thinking for one click at a time.
const quick = (model) =>
  ["google/gemini-3.5-flash", "google/gemini-4-neon"].includes(model) ||
  model.startsWith("openai/gpt-6")
    ? { reasoning: { effort: "low" } }
    : {};

// A used-up budget gets the same status as a request that it blocked.
async function refused(res, signal, label) {
  if (res.status !== 403) return serviceError(label, res.status);
  const { reason, limited } = await refusal(res, signal);
  const usedUp = limited || /^(?:Key|Budget) limit exceeded\b/.test(reason);
  return serviceError(label, usedUp ? 402 : 403);
}

class OpenRouter extends ChatCompletions {
  refused = refused;
  static stream = true;
  static label = "OpenRouter";
  static endpoint = "https://openrouter.ai/api/v1/chat/completions";
  static headers = { "X-Title": "Airdrift" };
  static rate = 24000;
  options() {
    return {
      ...quick(this.model),
      provider: {
        allow_fallbacks: false,
        ...(this.freeOnly
          ? { max_price: { prompt: 0, completion: 0, image: 0, request: 0 } }
          : {}),
      },
    };
  }
  async voiceReady() {
    if (!this.audioEnabled)
      throw Error("Choose an OpenRouter model with audio input in Settings.");
  }
}
// The same service, with speech turned into text on this computer. It works
// with every model that can see the screen, not only those that hear audio.
class OpenRouterText extends WhisperGateway {
  refused = refused;
  static stream = true;
  static label = OpenRouter.label;
  static endpoint = OpenRouter.endpoint;
  static headers = OpenRouter.headers;
  options() {
    return {
      ...quick(this.model),
      provider: {
        allow_fallbacks: false,
        ...(this.freeOnly
          ? { max_price: { prompt: 0, completion: 0, image: 0, request: 0 } }
          : {}),
      },
    };
  }
}
module.exports = { OpenRouter, OpenRouterText, catalog, validateKey };

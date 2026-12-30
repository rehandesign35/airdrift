const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { Workspace, Cases } = require("../app/workspace");
const { Phone } = require("../app/phone");
const { Guard } = require("../app/controls/guard");
const { googleRequest } = require("../app/quota");
function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "airdrift-agents-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (s) => Buffer.from(s).reverse(),
    decryptString: (b) => b.reverse().toString(),
  };
  const restart = () => new Workspace(dir, storage);
  return { dir, storage, restart, w: restart() };
}
test("agent instructions and optional notes stay isolated across restarts", (t) => {
  const { restart, w } = setup(t);
  assert.equal(w.current, undefined);
  const [jobs, support] = w.data.agents;
  w.edit("save", { ...jobs, learn: true, level: "full" });
  assert.equal(w.learn("Done\nAIRDRIFT_NOTE: Prefer remote work"), "Done");
  assert.match(w.prompt(), /Prefer remote work/);
  assert.throws(() => w.edit("note", { id: jobs.id, text: "my password" }));
  w.edit("select", { id: support.id });
  assert.doesNotMatch(w.prompt(), /remote work/);
  assert.notEqual(jobs.id, support.id);
  const back = restart();
  back.edit("select", { id: jobs.id });
  assert.equal(back.current.level, "full");
  back.edit("forget", { id: jobs.id, index: 0, text: "Prefer remote work" });
  assert.equal(restart().current.notes.length, 0);
  assert.throws(() => back.edit("select", { id: "../other" }));
});
test("full agent approval only relaxes sending, preserving sensitive actions", () => {
  const guard = { reviewMode: () => "full" };
  for (const kind of [
    "pay",
    "delete",
    "run",
    "agree",
    "record",
    "move",
    "unknown",
  ])
    assert.equal(Guard.prototype.asks.call(guard, {}, null, kind), true);
  assert.equal(Guard.prototype.asks.call(guard, {}, null, "send"), false);
  assert.equal(
    Guard.prototype.asks.call(guard, {}, { number: 1 }, "send"),
    true,
  );
});
test("encrypted history supports search, opt-out and deletion without screen data", (t) => {
  const { w, restart, storage } = setup(t);
  w.log("Find jobs", "Example data:image/jpeg;base64,ABCDE==");
  assert.ok(!fs.readFileSync(w.file).includes("Find jobs"));
  assert.equal(restart().state("JOBS").entries[0].answer, "Example [image]");
  assert.equal(w.state("missing").entries.length, 0);
  w.edit("history", { enabled: false });
  w.log("ignored", "answer");
  assert.equal(restart().data.entries.length, 1);
  w.edit("clear");
  assert.equal(restart().data.entries.length, 0);
  storage.isEncryptionAvailable = () => false;
  assert.throws(() => w.edit("history", { enabled: true }));
  assert.equal(w.data.history, false);
});
const plan = {
  case: "Order AB",
  facts: "Delivery confirmed",
  reply: "Thanks for confirming.",
  steps: "Reply, then open next case.",
};
test("case plans are read only, single use and bound to the approved reply", () => {
  const c = new Cases();
  c.start();
  c.check([{ action: "scroll" }]);
  assert.throws(() => c.check([{ action: "click" }]));
  assert.throws(() => c.finish("no plan"));
  c.finish(JSON.stringify(plan));
  const id = c.id;
  assert.throws(() => c.approve("old"));
  assert.match(c.approve(id), /Thanks for confirming/);
  assert.throws(() => c.approve(id));
  assert.throws(() => c.check([{ action: "type", text: "Something else" }]));
  c.check([{ action: "type", text: plan.reply }]);
  c.fail("Network unavailable");
  assert.equal(c.reason, "Network unavailable");
});
const init = {
  signal: new AbortController().signal,
  headers: { Authorization: "Bearer google" },
  body: JSON.stringify({ messages: [], reasoning_effort: "low" }),
};
const limited = (message) =>
  Response.json(
    { error: { message } },
    { status: 429, headers: { "retry-after": "3" } },
  );
test("Google minute retry respects wait and cancellation; never bills backup", async () => {
  let n = 0;
  const ok = await googleRequest(
    async () => (n++ ? Response.json({}) : limited("requests per minute")),
    "google",
    init,
    { delay: async (ms) => assert.equal(ms, 3000), status: () => {} },
  );
  assert.equal(ok.status, 200);
  assert.equal(n, 2);
  const ctrl = new AbortController();
  await assert.rejects(
    googleRequest(
      async () => limited("RPM"),
      "google",
      { ...init, signal: ctrl.signal },
      { delay: async () => ctrl.abort(), status: () => {} },
    ),
    /abort/i,
  );
});
test("daily fallback requires opt-in and uses only its own key and reported cost", async (t) => {
  const { w, restart } = setup(t);
  const request = async (url, options) => {
    if (url === "google") return limited("requests per day");
    assert.equal(url, "https://api.deepseek.com/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer backup");
    assert.equal(JSON.parse(options.body).stream, false);
    assert.equal(JSON.parse(options.body).reasoning_effort, undefined);
    return Response.json({ usage: { cost: "0.0021" }, choices: [] });
  };
  const cfg = { workspace: w, key: () => "backup", status: () => {} };
  assert.equal((await googleRequest(request, "google", init, cfg)).status, 429);
  w.edit("cap", { cap: 2 });
  await googleRequest(request, "google", init, cfg);
  assert.equal(restart().state().spent, 0.0021);
  for (let i = 0; i < 6; i++) w.reserve()(undefined);
  assert.throws(() => restart().reserve(), /budget/);
  w.edit("cap", { cap: 0 });
  w.edit("cap", { cap: 2 });
  assert.throws(() => w.reserve(), /budget/);
});
test("pairing checks identity, origin, one-time codes and revoked sessions", async (t) => {
  const phone = new Phone(async (action) => ({ action }));
  phone.server = { close() {}, closeAllConnections() {} };
  t.after(() => phone.stop());
  phone.code = "temporary";
  phone.until = Date.now() + 5000;
  const post = async (action, value, token, overrides = {}) => {
    const headers = {
      host: "node.example.ts.net:8443",
      origin: "https://node.example.ts.net:8443",
      "tailscale-user-login": "alice",
      "content-type": "application/json",
      authorization: "Bearer " + token,
      ...overrides,
    };
    const req = {
      url: "/control",
      method: "POST",
      headers,
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify({ action, value }));
      },
    };
    let result;
    await phone.route(req, {
      setHeader() {},
      writeHead(status) {
        result = { status };
      },
      end(raw) {
        Object.assign(result, JSON.parse(raw));
      },
    });
    return result;
  };
  assert.equal(
    (await post("pair", "temporary", null, { origin: "https://bad" })).status,
    403,
  );
  const { session } = await post("pair", "temporary");
  assert.ok(session);
  assert.equal((await post("pair", "temporary")).status, 401);
  assert.equal(
    (await post("state", null, session, { "tailscale-user-login": "bob" }))
      .status,
    401,
  );
  assert.equal((await post("state", null, session)).action, "state");
  let approved = false;
  const clear = phone.review(
    { title: "Click?" },
    "picture",
    (allow) => (approved = allow),
  );
  const { id } = phone.question();
  assert.throws(() => phone.decide("wrong", true));
  phone.decide(id, true);
  clear();
  assert.equal(approved, true);
  assert.throws(() => phone.decide(id, true));
  phone.stop();
  assert.equal((await post("state", null, session)).status, 403);
});

test("a phone can review a desktop case without accessing account settings or history", async (t) => {
  const { dir, storage } = setup(t);
  const { createHub } = require("../app/hub-main");
  let panel,
    handler,
    locked = false;
  const prompts = [];
  class Window {
    constructor() {
      panel = this;
      this.webContents = { setWindowOpenHandler() {}, on() {}, mainFrame: {} };
    }
    isDestroyed() {
      return false;
    }
    once() {}
    show() {}
    focus() {}
    hide() {}
    loadFile() {}
    destroy() {}
  }
  const hub = createHub({
    BrowserWindow: Window,
    dir,
    safeStorage: storage,
    ipcMain: { handle: (_, fn) => (handler = fn) },
    idle: () => true,
    locked: () => locked,
    language: () => "en",
    send: (text) => prompts.push(text),
    reset() {},
    stop() {},
    backupReady: () => false,
    screen: async () => "mock image",
  });
  t.after(() => hub.close());
  hub.open();
  const desktop = (action, value) =>
    handler(
      { sender: panel.webContents, senderFrame: panel.webContents.mainFrame },
      action,
      value,
    );
  assert.throws(() => handler({}, "state"), /Unknown window/);
  const mobile = hub.phone.dispatch;
  await desktop("select", { id: hub.store.data.agents[1].id });
  await desktop("case", { text: "Check the receipt" });
  hub.finish(hub.complete(JSON.stringify(plan)));
  const result = await mobile("state");
  assert.equal(result.cases.plan.reply, plan.reply);
  assert.equal(result.entries, undefined);
  assert.equal(result.agents, undefined);
  await assert.rejects(mobile("cap", { cap: 10 }), /desktop/);
  await mobile("approve", result.cases.id);
  assert.equal(hub.remote, true);
  assert.equal(prompts.length, 2);
  hub.finish(hub.complete("Opened the next case."));
  assert.equal((await mobile("state")).last, "Opened the next case.");
  assert.equal(hub.remote, false);
  await assert.rejects(mobile("approve", result.cases.id), /expired/);
  locked = true;
  await assert.rejects(mobile("state"), /Unlock/);
});

test("DeepSeek token-only usage conservatively bills peak rates", (t) => {
  const { w, restart } = setup(t);
  w.edit("cap", { cap: 5 });
  const settle = w.reserve();
  settle({ prompt_tokens: 10000, completion_tokens: 1000 });
  settle({ cost: 0 });
  assert.equal(restart().state().spent, 0.0042);
});

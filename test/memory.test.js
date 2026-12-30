const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { Memory, memoryCommand } = require("../app/memory");
const { local } = require("../app/commands");
const { CustomGateway } = require("../app/vercel");
const LocalVision = require("../app/local-vision");

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "airdrift-memory-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // A reversible test double. Native safeStorage is exercised separately.
  const store = {
    isEncryptionAvailable: () => true,
    encryptString: (s) => Buffer.from(s).reverse(),
    decryptString: (b) => b.reverse().toString(),
  };
  const restart = () => new Memory(dir, store);
  const m = restart();
  return { m, store, restart, send: (text) => m.apply(memoryCommand(text)) };
}

test("explicit preferences, corrections and deletion survive a fresh store", (t) => {
  const { m, send, restart } = setup(t);
  assert.ok(send("Hey Airdrift, remember that my browser is Chrome.").changed);
  assert.ok(send("remember correction: spell the project Airdrift").changed);
  assert.ok(send("remember browser is Edge").error);
  assert.match(
    restart().apply(memoryCommand("recall my browser")).text,
    /Chrome/,
  );
  assert.ok(send("update memory browser to Edge").changed);
  assert.equal(restart().entries.get("browser"), "Edge");
  assert.ok(send("forget browser").changed);
  assert.ok(restart().apply(memoryCommand("recall browser")).error);
  assert.deepEqual([...m.entries.keys()], ["correction"]);
  assert.equal(memoryCommand("update my document to use bold"), undefined);
  assert.equal(memoryCommand("type remember password"), undefined);
});

test("secrets are refused on both write paths and never reach disk", (t) => {
  const { m, send } = setup(t);
  for (const secret of [
    "my password",
    "API_key",
    "access-token",
    "my credentials",
    "ghp_abcdefghijk",
    "Bearer sample",
    "sk-proj-fakekey",
    "my pin",
    "private key",
    "https://user:pass@example.test",
    "aP4ss!word",
    "otp 123456",
    "p a s s w o r d",
    "hello\nworld",
  ]) {
    assert.ok(send("remember note is " + secret).error, secret);
    assert.ok(
      m.apply({ action: "add", key: "note", value: secret }).error,
      secret,
    );
  }
  assert.equal(fs.existsSync(m.file), false);
});

test("failure to encrypt, write or read never overwrites existing data", (t) => {
  const { m, send, store, restart } = setup(t);
  send("remember browser is Chrome");
  const bytes = fs.readFileSync(m.file);
  store.isEncryptionAvailable = () => false;
  assert.ok(send("forget browser").error);
  assert.equal(m.entries.get("browser"), "Chrome");
  store.isEncryptionAvailable = () => true;
  store.decryptString = () => {
    throw Error("locked");
  };
  const locked = restart();
  assert.ok(locked.apply(memoryCommand("remember browser is Edge")).error);
  assert.deepEqual(fs.readFileSync(m.file), bytes);
  m.file = path.join(m.file, "missing");
  assert.ok(send("forget browser").error);
  assert.equal(m.entries.get("browser"), "Chrome");
});

test("personalization selects only a validated app or an explicitly requested workflow", (t) => {
  const { m, send, restart } = setup(t);
  send("remember I prefer Chrome as my browser");
  send("remember morning workflow is desk-start");
  const next = restart();
  assert.equal(
    next.shortcut("open browser", local("open browser")).text,
    "chrome",
  );
  assert.equal(next.shortcut("open my browser and send", undefined), undefined);
  assert.equal(
    next.workflow("run my morning workflow"),
    "run workflow desk-start",
  );
  assert.equal(
    next.workflow("describe my morning workflow"),
    "describe my morning workflow",
  );
  send("update memory morning workflow to foo with delete");
  assert.equal(
    m.workflow("run my morning workflow"),
    "run my morning workflow",
  );
  send("update memory browser to calculator");
  assert.equal(
    m.shortcut("open browser", local("open browser")).text,
    "browser",
  );
});

test("external sharing defaults off, persists by consent and retrieves two matches at most", (t) => {
  const { m, send, restart } = setup(t);
  for (const [key, value] of [
    ["email style", "concise"],
    ["email greeting", "hello"],
    ["email tone", "polite"],
    ["browser", "Chrome"],
  ])
    send("remember " + key + " is " + value);
  assert.equal(m.context("draft email", false), "");
  assert.equal(m.context("show the weather", true), "");
  assert.equal(m.context("email password", true), "");
  assert.ok(m.apply({ action: "share", value: true }).changed);
  const result = restart().context("draft email", false);
  assert.match(result, /concise/);
  assert.match(result, /hello/);
  assert.doesNotMatch(result, /polite|Chrome/);
  m.apply({ action: "share", value: false });
  assert.equal(restart().context("email", false), "");
});

for (const localAI of [false, true])
  test(
    (localAI ? "local" : "cloud") +
      " request gets matches only for the current turn",
    async (t) => {
      const { m, send } = setup(t);
      send("remember email style is concise");
      send("remember browser is Chrome");
      m.apply({ action: "share", value: true });
      const sent = [];
      const Client = localAI ? LocalVision : CustomGateway;
      const bot = new Client(
        "sample",
        {
          provider: localAI ? "here" : "custom",
          model: "test",
          baseUrl: "http://127.0.0.1:8081/v1",
          preferences: "",
          memoryContext: (text) => m.context(text, localAI),
          arm() {},
          cancel() {},
          status() {},
          frame: async () => "data:image/jpeg;base64,AA==",
          act: assert.fail,
          error: assert.fail,
          done() {},
          server: async () => "http://127.0.0.1",
        },
        async (_, opts) => {
          sent.push(opts.body);
          return Response.json({
            choices: [
              {
                message: { role: "assistant", content: "Done" },
                finish_reason: "stop",
              },
            ],
          });
        },
      );
      if (localAI) {
        bot.sort = async () => "answer";
        bot.complete = async (messages) => {
          sent.push(JSON.stringify(messages));
          return "Done";
        };
      }
      await bot.ask("Describe the email on screen");
      await bot.ask("Describe the clock on screen");
      assert.equal(sent.length, 2);
      assert.match(sent[0], /concise/);
      assert.doesNotMatch(sent[0], /Chrome/);
      assert.doesNotMatch(sent[1], /concise|Chrome/);
      bot.close();
    },
  );

test("ordinary requests pass through and dated memories retain PIN protection", (t) => {
  const { m, send } = setup(t);
  for (const text of [
    "Forget it, open Chrome",
    "Remember to call Mom",
    "Recall what we discussed",
    "list memories and open Chrome",
  ])
    assert.equal(memoryCommand(text), undefined);
  assert.ok(send("remember project deadline is March 2027").changed);
  assert.ok(send("remember number is 2027").error);
  assert.ok(send("remember pin is March 2027").error);
  assert.match(
    m.apply({ action: "add", key: "The browser", value: "Firefox" }).warning,
    /cannot/,
  );
  assert.equal(m.entries.get("browser"), "Firefox");
  assert.ok(!send("recall browser").changed);
});

test("memory recovers valid entries and reset preserves unreadable bytes", (t) => {
  const { m, store, restart } = setup(t);
  const bytes = store.encryptString(
    JSON.stringify({
      version: 1,
      share: true,
      entries: [null, ["browser", "Edge"], ["password", "blocked"]],
    }),
  );
  fs.writeFileSync(m.file, bytes);
  const recovered = restart();
  assert.deepEqual([...recovered.entries], [["browser", "Edge"]]);
  const dir = path.dirname(m.file);
  const backup = fs.readdirSync(dir).find((name) => name.endsWith(".bak"));
  assert.deepEqual(fs.readFileSync(path.join(dir, backup)), bytes);
  fs.writeFileSync(m.file, "unreadable");
  const locked = restart();
  assert.ok(locked.error);
  assert.ok(locked.apply({ action: "reset" }).changed);
  assert.deepEqual(locked.snapshot(), {
    entries: [],
    share: false,
    error: undefined,
  });
  assert.ok(
    fs
      .readdirSync(dir)
      .some(
        (name) =>
          fs.readFileSync(path.join(dir, name), "utf8") === "unreadable",
      ),
  );
  assert.ok(locked.apply(memoryCommand("remember browser is Edge")).changed);
});

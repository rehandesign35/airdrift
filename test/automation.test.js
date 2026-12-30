const test = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
const {
  Automation,
  resolveFlow,
  program,
  spent,
  exportRows,
} = require("../app/automation");
const { catalog, rank, completion } = require("../app/routing");
const { Demonstration } = require("../app/demonstration");

const routes = [
  { id: "ollama", model: "small", free: true, local: true, quality: 1 },
  { id: "studio", model: "large", free: true, local: true, quality: 3 },
  { id: "google", model: "example", free: false, local: false, quality: 3 },
];
const policy = {
  mode: "Local Only",
  allowed: routes.map((r) => r.id + "/" + r.model),
  paid: false,
  day: 2,
  month: 5,
  reserve: 1,
  retries: 1,
};
async function setup(t, overrides = {}) {
  const agents = ["Planning", "Research", "Writing", "Verification"].map(
    (role) => ({ role, id: role, name: role, instructions: role, notes: [] }),
  );
  const store = {
    data: { agents },
    save(fn) {
      const copy = structuredClone(this.data);
      fn(copy);
      this.data = copy;
    },
  };
  const host = {
    idle: () => true,
    locked: () => false,
    catalog: () => routes,
    complete: async (r) => ({
      text: "Reviewed " + r.model,
      cost: 0,
      tokens: 9,
    }),
    ...overrides,
  };
  const engine = new Automation(store, host);
  t.after(() => engine.close());
  await engine.command("settings", policy);
  return { engine, store, host };
}
async function until(predicate) {
  for (let i = 0; i < 250; i++) {
    if (predicate()) return;
    await wait(10);
  }
  assert.fail("Task deadline exceeded");
}
test("Watch & Learn never interprets typed strings as key actions", () => {
  const d = new Demonstration({ on() {} });
  d.add("key", "Enter");
  assert.deepEqual(d.lines, []);
  d.state = "recording";
  d.add("key", "Secret");
  d.add("key", "Tab");
  d.add("click", "");
  d.add("click", "Next");
  assert.deepEqual(d.lines, ["press tab", "click {{control2}}", "click Next"]);
  d.stop();
  d.add("key", "Enter");
  assert.equal(d.lines.length, 3);
});
test("conditions and inputs survive bounded workflow expansion", () => {
  const steps = resolveFlow(
    "expect checked Ready\ndelay 600\nrepeat 2 press tab\ntype {{query}}",
    { query: "click Pay" },
  );
  assert.equal(steps[0].condition.value, true);
  assert.equal(steps[1].milliseconds, 600);
  assert.equal(steps.length, 5);
  assert.equal(steps[4].action, "type");
  assert.throws(() => program("type secret"));
  assert.throws(() => program("delay 90000"));
  assert.throws(() => program(Array(10).fill("repeat 8 wait").join("\n")));
});
test("routing never expands the allow-list or sends local-only prompts to cloud", () => {
  assert.deepEqual(
    rank(routes, policy, "review").map((r) => r.id),
    ["studio", "ollama"],
  );
  assert.equal(
    rank(
      routes,
      { ...policy, mode: "Free Only", paid: true, pin: "google" },
      "hello",
    ).length,
    0,
  );
  assert.equal(rank(routes, { ...policy, allowed: [] }, "hello").length, 0);
  assert.equal(
    rank(routes, { ...policy, mode: "Custom" }, "hello")[0].id,
    "ollama",
  );
  assert.ok(
    catalog({ openrouter: "sample:free" }, () => true, false).find(
      (r) => r.id === "openrouter",
    ).free,
  );
});
test("an invalid built-in endpoint cannot redirect local data", async () => {
  await assert.rejects(
    completion(
      { id: "here", model: "m" },
      [],
      new AbortController().signal,
      { start: async () => "https://example.com" },
      assert.fail,
    ),
    /endpoint/,
  );
});
test("coordinator runs independent assignments in parallel with per-agent project access", async (t) => {
  const calls = [];
  let active = 0,
    peak = 0;
  const { engine } = await setup(t, {
    complete: async (r, m) => {
      const agent = m[0].content.split("\n")[0];
      const data = JSON.parse(m[1].content);
      calls.push([agent, data]);
      active++;
      peak = Math.max(peak, active);
      await wait(10);
      active--;
      return { text: agent, cost: 0, tokens: 7 };
    },
  });
  await engine.command("project", {
    readers: ["Writing"],
    shared: "style preference",
    pins: {},
  });
  await engine.command("team", {
    prompt: "Review draft",
    agents: ["Research", "Writing"],
    priority: 5,
    parallel: true,
  });
  await until(() => engine.data.tasks.every((r) => r.status === "completed"));
  assert.equal(calls[0][0], "Planning");
  assert.equal(calls.at(-1)[0], "Verification");
  assert.equal(calls.at(-1)[1].inputs.length, 3);
  assert.equal(peak, 2);
  assert.deepEqual(
    calls.filter((x) => x[1].project).map((x) => x[0]),
    ["Writing"],
  );
  assert.equal(engine.data.usage.length, 4);
});
test("provider recovery preserves the original input, limits retries and records spending", async (t) => {
  const seen = [];
  const { engine } = await setup(t, {
    complete: async (r, m) => {
      seen.push([r.id, JSON.stringify(m)]);
      if (seen.length === 1)
        throw Object.assign(Error("HTTP 429"), { safe: true, retry: true });
      return { text: "Ready", cost: 0, tokens: 23 };
    },
  });
  await engine.command("single", { agent: "Writing", prompt: "review" });
  await until(() => engine.data.tasks[0].status === "completed");
  assert.equal(seen.length, 2);
  assert.notEqual(seen[0][0], seen[1][0]);
  assert.equal(seen[0][1], seen[1][1]);
  assert.equal(engine.data.tasks[0].tries, 1);
  assert.equal(spent(engine.data.usage).day, 0);
});
test("paid calls reserve before issuing a request and keep unknown amounts", async (t) => {
  let requests = 0;
  const { engine } = await setup(t, {
    complete: async () => {
      requests++;
      return { text: "Ready", cost: null, tokens: 12 };
    },
  });
  await engine.command("settings", {
    ...policy,
    mode: "Custom",
    paid: true,
    day: 1,
    allowed: ["google/example"],
  });
  for (const agent of ["Research", "Writing"])
    await engine.command("single", { agent, prompt: "Hello" });
  await until(() => engine.jobs.size === 0);
  assert.equal(requests, 1);
  assert.equal(engine.snapshot().spent.day, 1);
  assert.ok(engine.data.tasks.some((x) => x.status === "failed"));
  await engine.command("clear");
  assert.equal(engine.snapshot().spent.day, 1);
});
test("restart waits for approval and never replays a pending desktop mutation", async (t) => {
  const { engine, host, store } = await setup(t, { locked: () => true });
  await engine.command("single", {
    agent: "Writing",
    prompt: "Continue later",
  });
  store.data.automation.tasks.push({
    id: "desk",
    flow: "id",
    status: "running",
    deps: [],
  });
  const restored = new Automation(store, { ...host, locked: () => false });
  t.after(() => restored.close());
  assert.deepEqual(
    restored.data.tasks.map((r) => r.status),
    ["interrupted", "uncertain"],
  );
  restored.control("resume");
  await until(() => restored.jobs.size === 0);
  assert.deepEqual(
    restored.data.tasks.map((r) => r.status),
    ["completed", "uncertain"],
  );
});
test("workflow scheduling binds a revision and unconfirmed clicks never repeat", async (t) => {
  let runs = 0,
    revision;
  const { engine } = await setup(t, {
    schedule: (_, r) => {
      revision = r;
    },
    run: async () => {
      runs++;
      throw Error("target changed");
    },
  });
  await engine.command("saveFlow", { name: "Read", source: "click Next" });
  const f = engine.data.flows[0];
  await engine.command("schedule", { id: f.id, when: "daily at 14:00" });
  await engine.command("saveFlow", { ...f, source: "click Help" });
  await assert.rejects(
    engine.scheduled(revision, new AbortController().signal),
    /changed/,
  );
  await engine.command("replay", { id: f.id });
  await until(() => engine.jobs.size === 0);
  engine.control("retry");
  assert.equal(runs, 1);
  assert.equal(engine.data.tasks[0].status, "uncertain");
});
test("CSV quotes untrusted values and neutralizes spreadsheet formulas", () => {
  const csv = exportRows([{ prompt: "=1+1", result: 'a,"b"' }]);
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes('"a,""b"""'));
});

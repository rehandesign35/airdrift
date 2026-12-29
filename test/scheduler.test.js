const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Scheduler, schedule, parse, nextTime } = require("../app/scheduler");
const { routerModels } = require("../app/providers");
const {
  catalog,
  validateKey,
  OpenRouter,
  OpenRouterText,
} = require("../app/openrouter");
const storage = {
  isEncryptionAvailable: () => true,
  encryptString: (s) => Buffer.from(s),
  decryptString: (b) => b.toString(),
};
function fixture(t, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "airdrift-schedule-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { dir, scheduler: new Scheduler(dir, storage, options) };
}
test("natural schedules validate intervals and local calendar time", () => {
  const now = +new Date(2026, 11, 29, 12);
  assert.equal(schedule("in 5 minutes", now).at, now + 300000);
  assert.equal(schedule("every 2 hours", now).interval, 7200000);
  assert.equal(new Date(schedule("tomorrow at 09:30", now).at).getHours(), 9);
  assert.equal(schedule("daily at 09:00", now).interval, "daily");
  for (const bad of [
    "every 0 minutes",
    "in -1 hours",
    "today at 25:00",
    "someday",
    "at 2000-01-01T00:00",
  ])
    assert.throws(() => schedule(bad, now));
  assert.throws(() =>
    parse("schedule in 1 minute: schedule every 1 minute: recurse"),
  );
  assert.equal(nextTime({ at: 1000, interval: 60000 }, 121000), 181000);
});
test("create edit pause resume delete persist across restarts", (t) => {
  const { dir, scheduler: s } = fixture(t);
  s.apply("create", null, "schedule every 2 hours: remind me to stretch");
  const id = s.state.tasks[0].id;
  s.apply("edit", id, "schedule in 10 minutes: run my morning workflow");
  s.apply("pause", id);
  const restored = new Scheduler(dir, storage);
  assert.equal(restored.state.tasks[0].status, "paused");
  restored.apply("resume", id);
  assert.equal(restored.state.tasks[0].status, "scheduled");
  restored.apply("delete", id);
  assert.equal(new Scheduler(dir, storage).state.tasks.length, 0);
});
test("overlapping ticks execute once and skip missed recurring periods", async (t) => {
  let count = 0,
    release;
  const { scheduler: s } = fixture(t, {
    execute: () => {
      count++;
      return new Promise((r) => (release = r));
    },
  });
  s.apply("create", null, "schedule every 1 minute: remind me to stretch");
  s.state.tasks[0].at = Date.now() - 3600000;
  const running = s.tick();
  await s.tick();
  assert.equal(count, 1);
  release();
  await running;
  assert.equal(s.state.history[0].status, "completed");
  assert.ok(s.state.tasks[0].at > Date.now());
  await s.tick();
  assert.equal(count, 1);
});
test("cancellation aborts active work and pauses it", async (t) => {
  const { scheduler: s } = fixture(t, {
    execute: (_c, signal) =>
      new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(Error("cancelled"))),
      ),
  });
  s.apply("create", null, "schedule in 1 minute: open notepad");
  const task = s.state.tasks[0];
  task.at = Date.now() - 1;
  const running = s.tick();
  s.apply("pause", task.id);
  await running;
  assert.equal(task.status, "paused");
  assert.equal(s.state.history[0].status, "cancelled");
});
test("errors pause recurrence and interrupted claims never replay", async (t) => {
  const { dir, scheduler: s } = fixture(t, {
    execute: async () => {
      throw Error("failure");
    },
  });
  s.apply("create", null, "schedule every 1 minute: run workflow morning");
  s.state.tasks[0].at = Date.now() - 1;
  await s.tick();
  assert.equal(s.state.tasks[0].status, "paused");
  assert.equal(s.state.history[0].status, "failed");
  s.state.tasks[0].status = "running";
  s.persist();
  const recovered = new Scheduler(dir, storage);
  assert.equal(recovered.state.tasks[0].status, "paused");
  assert.equal(recovered.state.history[0].status, "interrupted");
});
test("corrupt storage is preserved and failed writes do not dispatch", async (t) => {
  const { dir, scheduler: s } = fixture(t, {
    execute: () => assert.fail("must not run"),
  });
  s.apply("create", null, "schedule in 1 minute: remind me to rest");
  s.state.tasks[0].at = Date.now() - 1;
  s.persist = () => {
    throw Error("disk");
  };
  await s.tick();
  assert.match(s.error, /claim/);
  fs.writeFileSync(path.join(dir, "tasks.v1"), "invalid");
  const broken = new Scheduler(dir, storage);
  assert.ok(broken.error);
  assert.throws(() =>
    broken.apply("create", null, "schedule in 1 minute: reminder"),
  );
  assert.equal(fs.readFileSync(path.join(dir, "tasks.v1"), "utf8"), "invalid");
});
test("catalog retains pricing and capabilities without inferring free from names", () => {
  const model = (id, pricing) => ({
    id,
    name: id,
    pricing,
    architecture: { input_modalities: ["image"] },
    supported_parameters: ["tools"],
  });
  const list = routerModels([
    model("free", { prompt: "0", completion: "0" }),
    model("paid:free", { prompt: "0.01", completion: "0" }),
    model("unknown"),
    model("dynamic", { prompt: "-1", completion: "-1" }),
    { id: "text" },
  ]);
  assert.equal(list.find((m) => m.id === "free").free, true);
  assert.ok(list.filter((m) => m.id !== "free").every((m) => !m.free));
  assert.equal(list.find((m) => m.id === "text").sees, false);
  assert.equal(list.find((m) => m.id === "free").tools, true);
});
test("catalog caches requests, reports rate limits and validates keys without inference", async () => {
  let calls = 0;
  const request = async () => {
    calls++;
    return { ok: true, json: async () => ({ data: [{ id: "test" }] }) };
  };
  await catalog(request, true);
  await catalog(request);
  assert.equal(calls, 1);
  await assert.rejects(
    catalog(async () => ({ ok: false, status: 429 }), true),
    /rate limit/,
  );
  await assert.rejects(
    validateKey("fake", async () => ({ ok: false, status: 401 })),
    /not accepted/,
  );
  await validateKey("fake", async (url) => {
    assert.ok(url.endsWith("/key"));
    return { ok: true };
  });
  for (const Class of [OpenRouter, OpenRouterText]) {
    const options = Class.prototype.options.call({
      model: "test",
      freeOnly: true,
    });
    assert.equal(options.provider.max_price.prompt, 0);
    assert.equal(options.provider.allow_fallbacks, false);
  }
});

test("idle scheduling sleeps until work exists and cancels its wakeup when paused", async t=>{
 t.mock.timers.enable({apis:["Date","setTimeout"],now:Date.UTC(2026,11,29)});
 let calls=0;
 const {scheduler:s}=fixture(t,{execute:async()=>{calls++;}});
 s.start();
 assert.equal(s.timer,undefined);
 const id=s.apply("create",null,"schedule in 1 minute: remind me to stretch").tasks[0].id;
 s.apply("pause",id);
 t.mock.timers.tick(61000);
 assert.equal(calls,0);
 s.apply("resume",id);
 t.mock.timers.tick(60000);
 await Promise.resolve();
 assert.equal(calls,1);
 assert.equal(s.state.tasks[0].status,"completed");
 s.close();
});

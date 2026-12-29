const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { saveFile } = require("./save-file");

function schedule(text, now = Date.now()) {
  let m,
    at,
    interval = 0;
  text = text.trim();
  if ((m = /^in (\d+) (minutes?|hours?|days?)$/i.exec(text))) {
    at =
      now +
      Number(m[1]) *
        { minute: 60000, hour: 3600000, day: 86400000 }[
          m[2].toLowerCase().replace(/s$/, "")
        ];
  } else if ((m = /^every (\d+) (minutes?|hours?|days?)$/i.exec(text))) {
    interval =
      Number(m[1]) *
      { minute: 60000, hour: 3600000, day: 86400000 }[
        m[2].toLowerCase().replace(/s$/, "")
      ];
    at = now + interval;
  } else if (
    (m = /^(daily|tomorrow|today) at (\d{1,2}):(\d{2})$/i.exec(text))
  ) {
    const d = new Date(now);
    if (+m[2] > 23 || +m[3] > 59)
      throw Error("Use a time from 00:00 to 23:59.");
    d.setHours(+m[2], +m[3], 0, 0);
    if (
      m[1].toLowerCase() === "tomorrow" ||
      (m[1].toLowerCase() === "daily" && +d <= now)
    )
      d.setDate(d.getDate() + 1);
    at = +d;
    if (m[1].toLowerCase() === "daily") interval = "daily";
  } else if (
    /^at \d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?$/.test(
      text,
    )
  )
    at = Date.parse(text.slice(3));
  if (
    !Number.isFinite(at) ||
    at < now + 1000 ||
    at > now + 366 * 86400000 ||
    (typeof interval === "number" && interval && interval < 60000)
  )
    throw Error(
      "Use in 5 minutes, every 2 hours, daily at 09:00, tomorrow at 14:30, or at 2027-01-01T09:00. Minimum interval: 1 minute.",
    );
  return { at, interval };
}
function nextTime(task, now) {
  if (task.interval === "daily") {
    const d = new Date(task.at);
    do {
      d.setDate(d.getDate() + 1);
    } while (+d <= now);
    return +d;
  }
  return (
    task.at +
    (Math.floor(Math.max(0, now - task.at) / task.interval) + 1) * task.interval
  );
}
function parse(text) {
  const m = /^schedule (.+?)\s*:\s+(.+)$/is.exec(text.trim());
  if (!m) throw Error("Use schedule every 2 hours: remind me to take a break.");
  const command = m[2].trim();
  if (
    !command ||
    command.length > 1000 ||
    /^(?:schedule|pause task|resume task|delete task|edit task|learn workflow|save workflow|delete workflow|remember|forget|update memory)\b/i.test(
      command,
    )
  )
    throw Error(
      "Schedule a reminder, desktop request, or run my named workflow. Tasks cannot create other tasks or change memory.",
    );
  return { timing: m[1].trim(), command };
}
class Scheduler {
  constructor(directory, storage, options = {}) {
    this.file = path.join(directory, "tasks.v1");
    this.storage = storage;
    this.options = options;
    this.state = { tasks: [], history: [] };
    this.active = null;
    try {
      if (fs.existsSync(this.file)) {
        this.state = JSON.parse(
          storage.decryptString(fs.readFileSync(this.file)),
        );
        if (
          !Array.isArray(this.state.tasks) ||
          this.state.tasks.length > 100 ||
          !Array.isArray(this.state.history)
        )
          throw Error();
        for (const t of this.state.tasks) {
          if (
            !t.id ||
            !Number.isFinite(t.at) ||
            typeof t.command !== "string" ||
            !(
              t.interval === "daily" ||
              t.interval === 0 ||
              (Number.isFinite(t.interval) && t.interval >= 60000)
            )
          )
            throw Error();
          if (t.status === "running") {
            t.status = "paused";
            this.record(t, "interrupted");
          }
        }
        this.persist();
      }
    } catch {
      this.error = "Scheduled tasks unavailable. The saved file was preserved.";
    }
  }
  persist() {
    if (this.error) throw Error(this.error);
    if (!this.storage.isEncryptionAvailable())
      throw Error("System encryption is unavailable.");
    saveFile(this.file, this.storage.encryptString(JSON.stringify(this.state)));
  }
  snapshot() {
    return structuredClone({ ...this.state, error: this.error });
  }
  record(t, status) {
    this.state.history.unshift({
      id: t.id,
      command: t.command,
      time: Date.now(),
      status,
    });
    this.state.history = this.state.history.slice(0, 200);
  }
  apply(action, id, text) {
    if (this.error) throw Error(this.error);
    const before = structuredClone(this.state);
    const t = this.state.tasks.find((t) => t.id === id);
    if (action === "create" || action === "edit") {
      if (action === "edit" && (!t || this.active?.id === id))
        throw Error("Pause the task before editing.");
      if (action === "create" && this.state.tasks.length >= 100)
        throw Error("Maximum 100 tasks.");
      const p = parse(text);
      const value = { ...p, ...schedule(p.timing), status: "scheduled" };
      if (t) Object.assign(t, value);
      else this.state.tasks.push({ id: randomUUID(), ...value });
    } else {
      if (!t) throw Error("Task not found.");
      if (!["pause", "resume", "delete"].includes(action))
        throw Error("Unknown task operation.");
      if (action === "resume") {
        if (this.active?.id === id)
          throw Error("Wait for cancellation to finish.");
        t.at = schedule(t.timing).at;
        t.status = "scheduled";
      } else if (action === "pause") t.status = "paused";
      else this.state.tasks = this.state.tasks.filter((x) => x !== t);
    }
    try {
      this.persist();
    } catch (e) {
      this.state = before;
      throw e;
    }
    if (["pause", "delete"].includes(action) && this.active?.id === id)
      this.active.controller.abort();
    this.arm();
    return this.snapshot();
  }
  async tick(now = Date.now()) {
    if (this.error || this.active || this.options.idle?.() === false) return;
    const t = this.state.tasks.find(
      (t) => t.status === "scheduled" && t.at <= now,
    );
    if (!t) return;
    const controller = new AbortController();
    this.active = { id: t.id, controller };
    // Persist the claim before any side effect. Interrupted claims are never retried.
    t.status = "running";
    try {
      this.persist();
    } catch {
      this.error = "Could not save the task claim. Tasks stopped.";
      this.active = null;
      return;
    }
    const timeout = setTimeout(() => controller.abort(), 120000);
    let status = "completed";
    try {
      await this.options.execute(t.command, controller.signal);
      if (controller.signal.aborted) status = "cancelled";
    } catch {
      status = controller.signal.aborted ? "cancelled" : "failed";
    } finally {
      clearTimeout(timeout);
    }
    this.record(t, status);
    const current = this.state.tasks.find(item => item.id === t.id);
    if (current?.status === "running") {
      current.status =
        status === "completed"
          ? t.interval
            ? "scheduled"
            : "completed"
          : "paused";
      if (t.interval && status === "completed") current.at = nextTime(t, Math.max(now, Date.now()));
    }
    try {
      this.persist();
    } catch {
      this.error = "Could not save task completion. Tasks stopped.";
    }
    this.active = null;
    this.options.notify?.(status);
  }
  start() {
    this.enabled = true;
    this.arm();
  }
  arm() {
    clearTimeout(this.timer);
    if (!this.enabled || this.active || this.error) return;
    const due = Math.min(...this.state.tasks.filter(t=>t.status==="scheduled").map(t=>t.at));
    if (!Number.isFinite(due)) return;
    // No wakeups when empty. Recheck wall-clock changes at most once per minute.
    this.timer = setTimeout(async () => {
      try { await this.tick(); }
      catch { this.error = "Task service stopped. Check task history."; }
      finally { this.arm(); }
    }, Math.max(1000, Math.min(60000,due-Date.now())));
    this.timer.unref?.();
  }
  close() {
    this.enabled = false;
    clearTimeout(this.timer);
    this.active?.controller.abort();
  }
}
module.exports = { Scheduler, schedule, parse, nextTime };

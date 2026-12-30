const path = require("node:path");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { Workspace, Cases } = require("./workspace");
const { Phone } = require("./phone");

function chrome(dir, agent) {
  if (!agent) throw Error("Select an agent first.");
  const candidates =
    process.platform === "win32"
      ? [
          process.env.ProgramFiles,
          process.env["ProgramFiles(x86)"],
          process.env.LOCALAPPDATA,
        ]
          .filter(Boolean)
          .map((root) =>
            path.join(root, "Google", "Chrome", "Application", "chrome.exe"),
          )
      : process.platform === "darwin"
        ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
        : ["/usr/bin/google-chrome", "/usr/bin/chromium"];
  const file = candidates.find((f) => fs.existsSync(f));
  if (!file) throw Error("Chrome was not found.");
  return new Promise((resolve, reject) => {
    const child = spawn(
      file,
      [
        "--user-data-dir=" + path.join(dir, "agent-chrome", agent.id),
        "--no-first-run",
        "--new-window",
        "about:blank",
      ],
      { detached: true, stdio: "ignore" },
    );
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}
function createHub({
  BrowserWindow,
  ipcMain,
  safeStorage,
  dir,
  idle,
  locked,
  screen,
  send,
  stop,
  reset,
  backupReady,
  automationHost,
  language,
}) {
  const store = new Workspace(dir, safeStorage);
  const cases = new Cases();
  const demo =
    automationHost &&
    new (require("./demonstration").Demonstration)(
      ipcMain,
      automationHost.native,
    );
  const engine =
    automationHost &&
    new (require("./automation").Automation)(store, {
      ...automationHost,
      locked,
      idle: () => idle() && demo.state === "idle",
      record: () => demo.snapshot(),
      run: (steps, signal, recovery) => {
        ensureIdle();
        panel?.hide();
        return automationHost.run(steps, signal, recovery);
      },
    });
  const timer =
    engine &&
    setInterval(() => {
      try {
        engine.pump();
      } catch (e) {
        fault = e.message;
      }
    }, 1000);
  timer?.unref();
  const translate = (message) =>
    require("./i18n").translate(language(), message);
  async function translated(action, value, mobile) {
    try {
      return await dispatch(action, value, mobile);
    } catch (error) {
      throw Error(translate(error.message));
    }
  }
  const phone = new Phone((action, value) => translated(action, value, true));
  let panel,
    remote = false,
    transcript = "",
    activePrompt = "",
    fault = "";
  function open() {
    if (!panel || panel.isDestroyed()) {
      panel = new BrowserWindow({
        width: 840,
        height: 740,
        minWidth: 390,
        minHeight: 480,
        title: "Airdrift",
        autoHideMenuBar: true,
        backgroundColor: "#10171e",
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          preload: path.join(__dirname, "hub-preload.js"),
        },
      });
      panel.once("closed", () => {
        demo?.stop();
        panel = undefined;
      });
      panel.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      panel.webContents.on("will-navigate", (e) => e.preventDefault());
      panel.loadFile(path.join(__dirname, "hub.html"));
    }
    panel.show();
    panel.focus();
  }
  const snapshot = (mobile, query = "") => {
    if (panel && demo?.state === "idle" && panel.isAlwaysOnTop?.()) {
      panel.setAlwaysOnTop(false);
      panel.setTitle("Airdrift");
    }
    const common = {
      busy: !idle(),
      agent: store.current?.name || "",
      cases: {
        phase: cases.phase,
        plan: cases.plan,
        reason: cases.reason,
        id: cases.id,
      },
      last: phone.last,
      question: phone.question(),
      fault,
      language: language(),
    };
    return mobile
      ? common
      : {
          ...common,
          ...store.state(query),
          automation: engine?.snapshot(),
          phone: phone.state(),
          backupReady: backupReady(),
        };
  };
  function ensureIdle() {
    if (!idle() || locked())
      throw Error("Finish or stop the active task first.");
  }
  function cleanRevision(text) {
    if (typeof text !== "string" || !text.trim() || text.length > 1200)
      throw Error("Enter a short request.");
    return (
      "Revise the proposal for " + cases.plan.case + " as requested: " + text
    );
  }
  function begin(text, mobile) {
    if (typeof text !== "string" || !text.trim() || text.length > 16000)
      throw Error("Check the request length.");
    reset();
    remote = mobile;
    phone.last = "";
    panel?.hide();
    activePrompt = text;
    transcript = text;
    try {
      Promise.resolve(send(text)).catch((e) => stop(e.message));
    } catch (e) {
      stop(e.message);
      throw e;
    }
  }
  async function dispatch(action, value, mobile = false) {
    if (locked()) throw Error("Unlock the desktop first.");
    if (action === "state")
      return snapshot(mobile, typeof value === "string" ? value : "");
    if (!mobile && action === "automation" && engine) {
      const { op, data = {} } = value;
      if (op === "record") {
        ensureIdle();
        await demo.start(data);
        if (data.native) {
          panel.setAlwaysOnTop(true);
          panel.setTitle("Airdrift · ● REC");
        }
      } else if (op === "hold") demo.toggle(false);
      else if (op === "continue") demo.toggle(true);
      else if (op === "end") demo.stop();
      else {
        if (op === "replay") ensureIdle();
        await engine.command(op, data);
      }
      return {};
    }
    if (action === "stop") {
      try {
        if (!mobile) {
          demo?.stop();
          engine?.control("stop");
        }
      } finally {
        stop("Stopped");
      }
      cases.reset();
      return {};
    }
    if (action === "decision") {
      phone.decide(value.id, value.allow);
      return {};
    }
    if (action === "screen") {
      if (!mobile || !phone.session) throw Error("Phone not paired.");
      return { image: await screen() };
    }
    if (action === "disconnect" && !mobile) {
      if (remote) stop("Disconnected");
      phone.stop();
      return {};
    }
    ensureIdle();
    if (action === "ask") {
      if (typeof value !== "string" || value.length > 3000 || !value.trim())
        throw Error("Enter a short request.");
      cases.reset();
      begin(value, mobile);
      return {};
    }
    if (action === "case" || action === "revise") {
      if (!store.current) throw Error("Select a support agent first.");
      if (
        action === "revise" &&
        (cases.phase !== "review" || value.id !== cases.id)
      )
        throw Error("Plan expired.");
      const prompt = cases.start(
        action === "revise" ? cleanRevision(value.text) : value?.text,
      );
      begin(prompt, mobile);
      transcript = cases.task;
      return {};
    }
    if (action === "approve") {
      const prompt = cases.approve(value);
      begin(prompt, mobile);
      transcript = "Approved case " + cases.plan.case;
      return {};
    }
    if (action === "skip") {
      if (cases.phase !== "review" || value !== cases.id)
        throw Error("Plan expired.");
      cases.reset();
      phone.last = "Skipped. No reply sent.";
      return {};
    }
    if (mobile) throw Error("Use desktop Settings.");
    if (action === "pair") {
      await phone.start();
      return {};
    }
    if (action === "chrome") {
      await chrome(dir, store.current);
      return {};
    }
    if (action === "cap" && value?.cap && !backupReady())
      throw Error("Save a DeepSeek key in Your AI first.");
    store.edit(action, value);
    if (
      ["select", "save", "note", "forget", "clear", "history"].includes(action)
    ) {
      reset();
      cases.reset();
      phone.last = "";
      transcript = activePrompt = "";
    }
    return {};
  }
  ipcMain.handle("agent-action", (event, action, value) => {
    if (
      !panel ||
      panel.isDestroyed() ||
      event.sender !== panel.webContents ||
      event.senderFrame !== panel.webContents.mainFrame
    )
      throw Error("Unknown window.");
    return translated(action, value, false);
  });
  return {
    open,
    store,
    phone,
    cases,
    engine,
    interrupt() {
      demo?.stop();
      try {
        if (
          engine?.data.tasks.some((t) =>
            ["queued", "running", "retrying"].includes(t.status),
          )
        )
          engine.control("pause");
      } catch (e) {
        fault = e.message;
      }
    },
    launch: () => chrome(dir, store.current),
    get remote() {
      return remote;
    },
    get direct() {
      return !!activePrompt;
    },
    capture(text) {
      if (!activePrompt) {
        if (cases.phase === "review") cases.reset();
        transcript = text;
      }
    },
    complete(answer) {
      if (!["reading", "executing"].includes(cases.phase)) {
        try {
          return store.learn(answer);
        } catch (e) {
          fault = e.message;
          return answer;
        }
      }
      return cases.finish(answer);
    },
    finish(message) {
      const answer =
        typeof message === "string"
          ? message
          : message?.text || message?.title || "";
      if (phone.session || activePrompt) phone.last = answer;
      try {
        store.log(transcript, answer);
      } catch (e) {
        fault = e.message;
      }
      transcript = activePrompt = "";
      remote = false;
      if (cases.phase === "review") open();
    },
    stopped(reason) {
      const inCase = ["reading", "executing"].includes(cases.phase);
      cases.fail(reason);
      if (activePrompt || inCase) phone.last = reason || "Stopped";
      transcript = activePrompt = "";
      remote = false;
      if (inCase && !locked()) open();
    },
    close() {
      clearInterval(timer);
      engine?.close();
      demo?.stop();
      phone.stop();
      panel?.destroy();
    },
  };
}
module.exports = { createHub };

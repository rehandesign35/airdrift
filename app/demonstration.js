const { browserURL, windowFor } = require("./browser");
const path = require("node:path");
const keys = new Map(
  Object.entries({
    ArrowLeft: "press left",
    ArrowRight: "press right",
    ArrowUp: "press up",
    ArrowDown: "press down",
    Tab: "press tab",
    ShiftTab: "press shift+tab",
    Escape: "press escape",
    Enter: "press enter",
    PageUp: "page up",
    PageDown: "page down",
  }),
);
class Demonstration {
  constructor(ipc, native) {
    this.native = native;
    this.state = "idle";
    this.lines = [];
    ipc.on("demo-action", (e, kind, value) => {
      if (
        !this.win ||
        this.win.isDestroyed() ||
        this.state !== "recording" ||
        !this.win.isFocused()
      )
        return;
      const wc = this.win.webContents;
      if (e.sender !== wc || e.senderFrame !== wc.mainFrame) return;
      this.add(kind, value);
    });
  }
  add(kind, value) {
    if (this.state !== "recording") return;
    const line =
      kind === "click"
        ? "click " +
          (/^[A-Za-z]{1,20}$/.test(value) && value
            ? value
            : "{{control" + (this.lines.length + 1) + "}}")
        : keys.get(value);
    if (!line) return;
    this.lines.push(line);
    if (this.lines.length >= 64) this.stop();
  }
  snapshot() {
    return { state: this.state, lines: this.lines, native: !!this.native };
  }
  async start(p) {
    if (
      p.consent === true &&
      p.native &&
      this.native &&
      this.state === "idle"
    ) {
      this.state = "arming";
      this.lines = [];
      const owner = (this.controller = new AbortController());
      require("./watch-window")
        .watchWindow(this.native, this, owner.signal)
        .catch(() => {})
        .finally(() => {
          if (this.controller === owner) this.stop();
        });
      return;
    }
    if (p.consent !== true || this.state !== "idle" || !browserURL(p.url))
      throw Error("Use HTTPS and confirm recording");
    this.origin = new URL(p.url).origin;
    const win = (this.win = windowFor(
      require("electron"),
      this.origin,
      path.join(__dirname, "demo-preload.js"),
    ));
    this.lines = [];
    win.once("closed", () => {
      if (this.win === win) {
        this.win = null;
        this.state = "idle";
      }
    });
    this.toggle(true);
    win.on("unresponsive", () => this.stop());
    try {
      await win.loadURL(p.url);
      if (!win.isDestroyed()) win.show();
    } catch {
      this.stop();
      throw Error("Unable to load demonstration");
    }
  }
  toggle(on) {
    if (this.controller) {
      this.state = on ? "recording" : "paused";
      return;
    }
    if (!this.win || this.win.isDestroyed()) return;
    this.state = on ? "recording" : "paused";
    this.win.setTitle(
      "Airdrift · " + (on ? "● REC" : "Ⅱ PAUSED") + " · " + this.origin,
    );
  }
  stop() {
    this.controller?.abort();
    this.controller = null;
    if (this.win && !this.win.isDestroyed()) this.win.destroy();
    this.win = null;
    this.state = "idle";
  }
}
module.exports = { Demonstration };

// Windows demonstration. Observe the chosen foreground window only.
// Never subscribe to system keyboard events, inspect values, or persist coordinates.
const { platformAccess } = require("./controls/platform");
const { setTimeout: delay } = require("node:timers/promises");
const generic =
  /^(Next|Previous|Back|Forward|Home|Menu|Help|Settings|Close|OK|Open|Cancel|Search|Filter|Sort|View|More|Continue|Play|Pause|Refresh|Details|Options|About|Start|Finish|Done|Save|New|Edit|Copy|Print|Download)$/i;
async function watchWindow({ driver, front, available }, demo, signal) {
  const sleep = (ms) => delay(ms, undefined, { signal });
  const access = platformAccess();
  try {
    await sleep(4500);
    const target = front();
    if (!target || !available()) return;
    demo.state = "recording";
    let down = driver.leftPressed(),
      items = [],
      stamp = 0,
      pending = false,
      failures = 0;
    const current = () => !signal.aborted && front() === target && available();
    const observe = async () => {
      pending = true;
      try {
        const found = await access.run("snapshot", { named: true });
        if (!current()) return;
        if (!found || found.truncated) {
          failures++;
          items = [];
          return;
        }
        failures = 0;
        items = found.controls
          .filter((c) =>
            [
              "button",
              "tab",
              "menuitem",
              "link",
              "checkbox",
              "radio",
              "switch",
            ].includes(c.role),
          )
          .map((c) => ({
            x: c.x,
            y: c.y,
            w: c.width,
            h: c.height,
            name: generic.test(c.name) ? c.name : "",
          }));
      } finally {
        pending = false;
      }
    };
    while (current() && failures < 3) {
      if (demo.state === "paused") {
        await sleep(150);
        continue;
      }
      const now = Date.now();
      if (!pending && now - stamp > 500) {
        stamp = now;
        observe().catch(() => failures++);
      }
      const pressed = driver.leftPressed();
      if (pressed && !down && current()) {
        const { x, y } = driver.cursorPixels();
        const match = items.filter(
          (c) => x >= c.x && y >= c.y && x < c.x + c.w && y < c.y + c.h,
        );
        if (match.length === 1) demo.add("click", match[0].name);
      }
      down = pressed;
      await sleep(25);
    }
  } finally {
    access.close();
  }
}
module.exports = { watchWindow };

const { browserURL } = require("./browser");
const { local, spoken, withoutCommandPrefix } = require("./commands");
const { cost } = require("./controls/cost");
const { cleanName } = require("./controls/map");

// Reserve even incomplete commands locally. Neither a typo nor a missing
// window should send a page address or the contents of a field to a model.
function browserCommand(input) {
  const raw = withoutCommandPrefix(input.trimStart());
  const value = raw.trimEnd();
  if (!/^(?:(?:open|close)\s+)?browser\b/i.test(value)) return;
  // A whole command can end like a sentence or say please, in any language.
  // Only what someone types into a field gets long.
  if (value.length <= 100 && !/^browser (?:tab|new|back|forward|close|fill|type|select|click|in)\b/i.test(value)) {
    const step = local(value);
    // That’s the usual browser, and a built-in command.
    if (step?.action === "open" && step.text === "browser") return;
    if (spoken(value) === "close browser") return { action: "close" };
  }
  const invalid = { action: "invalid" };
  const tab = /^browser tab ([1-8])$/i.exec(value);
  if (tab) return {action:"tab", index:Number(tab[1])-1};
  const add = /^browser new tab (\S+)$/i.exec(value);
  if (add) {
    const url = browserURL(add[1]);
    return url ? {action:"new",url} : invalid;
  }
  const nav = /^browser (back|forward|close tab|tabs)$/i.exec(value);
  if (nav) return {action:nav[1].toLowerCase()};
  if (/^browser fill /i.test(value)) {
    if (value.length > 5000) return invalid;
    const fields = value.slice(13).split(/\s+;\s+/);
    if (fields.length > 8 || fields.some(f=>! /^(type|select) /i.test(f))) return invalid;
    const steps=fields.map(f=>browserCommand("browser "+f));
    return steps.every(s=>["type","select"].includes(s?.action)) ? {action:"fill",steps} : invalid;
  }
  const open = /^open\s+browser\s+(.+)$/iu.exec(value);
  if (open) {
    // An address has no spaces, so what follows one isn't part of it.
    const polite = /^(\S+?),?\s+please[.!]?$/i.exec(open[1]);
    const url = browserURL(polite?.[1] ?? open[1]);
    return url ? { action: "open", url } : invalid;
  }
  // Only an explicit prefix scopes the search. Names such as “Sign in”
  // and replacement text containing “>” keep their literal meaning.
  const scoped = /^browser\s+in\s+([^>]+)>\s*(.+)$/isu.exec(raw);
  const context = scoped ? { scope: cleanName(scoped[1]) } : {};
  if (scoped && !context.scope) return invalid;
  const command = scoped ? scoped[2] : raw.replace(/^browser\s+/i, "");
  const click = /^click\s+(.+)$/iu.exec(command.trimEnd());
  if (click) {
    const name = cleanName(click[1]);
    return name ? { action: "click", name, ...context } : invalid;
  }
  const field = /^(type|select)\s+([^=]+)=(?: )?([\s\S]+)$/iu.exec(command);
  if (field) {
    const name = cleanName(field[2]);
    const action = field[1].toLowerCase();
    const text = action === "select" ? cleanName(field[3]) : field[3];
    if (name && text.trim() && text.length <= 5000 && !/[\0\r]/.test(text))
      return { action, name, text, ...context };
  }
  return invalid;
}

function browserProposal({
  action,
  name,
  scope,
  role,
  origin,
  signal,
  frame,
  x,
  y,
  w,
  h,
  text,
}) {
  const item = { name, role, w, h, scope };
  const step = action === "click" ? { action, x, y } : { action, text };
  return {
    step,
    item,
    app: { name: origin },
    kind: cost(step, { item }),
    hand: true,
    browser: true,
    signal,
    frame,
  };
}

const errors = {
  missing:
    "Open a site first. Type “open browser” followed by its https:// address.",
  ambiguous: "Keep one matching control in view and check its name.",
  changed: "The page changed. Check the control and try again.",
  unconfirmed:
    "Airdrift couldn’t confirm the change. Check the page before continuing.",
  refused: "Check the browser command. Use one site and one visible control.",
  load: "Couldn’t open this page. Check the site’s final https:// address.",
  cancelled: "Cancelled",
};
function browserMessage(code) {
  return Object.hasOwn(errors, code) ? errors[code] : errors.refused;
}

module.exports = { browserCommand, browserProposal, browserMessage };

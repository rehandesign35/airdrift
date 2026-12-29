// Each phrase maps to one action. Keep unrecognized clauses intact for the model.
const keys = {
  "open another tab": "primary+t",
  "create a new tab": "primary+t",
  "new tab": "primary+t",
  "open a new tab": "primary+t",
  "open new tab": "primary+t",
  "next tab": "ctrl+tab",
  "previous tab": "ctrl+shift+tab",
  "last tab": "primary+9",
  "reopen closed tab": "primary+shift+t",
  "reopen the last tab": "primary+shift+t",
  "go to the address bar": "primary+l",
  "focus address bar": "primary+l",
  "address bar": "primary+l",
  "select the address bar": "primary+l",
  "focus the address bar": "primary+l",
  "find in page": "primary+f",
  "find on page": "primary+f",
  "find on this page": "primary+f",
  "zoom in": "primary+=",
  "zoom out": "primary+-",
  "reset zoom": "primary+0",
  "actual size": "primary+0",
  "page down": "pagedown",
  "page up": "pageup",
  "select all": "primary+a",
  "copy selection": "primary+c",
  "copy the selection": "primary+c",
  "copy selected text": "primary+c",
  "bold the selection": "primary+b",
  "bold selected text": "primary+b",
  "italicize the selection": "primary+i",
  "italicize selected text": "primary+i",
  "underline the selection": "primary+u",
  "underline selected text": "primary+u",
};
const navigation = {
  "go back": ["primary+[", "alt+left"],
  "go forward": ["primary+]", "alt+right"],
  "switch applications": ["primary+tab","alt+tab"],
  "previous app": ["primary+shift+tab","alt+shift+tab"],
  "switch apps": ["primary+tab", "alt+tab"],
  "scroll to top": ["primary+up", "ctrl+home"],
  "scroll to bottom": ["primary+down", "ctrl+end"],
  "scroll to the top": ["primary+up", "ctrl+home"],
  "scroll to the bottom": ["primary+down", "ctrl+end"],
  "start of line": ["primary+left", "home"],
  "end of line": ["primary+right", "end"],
  "select to the start of the line": ["primary+shift+left", "shift+home"],
  "select to the end of the line": ["primary+shift+right", "shift+end"],
  "select previous word": ["alt+shift+left", "ctrl+shift+left"],
  "select next word": ["alt+shift+right", "ctrl+shift+right"],
};
const windowsKeys = {
  "snap window left": "meta+left",
  "snap window right": "meta+right",
  "maximize window": "meta+up",
  "open task view": "meta+tab",
  "open clipboard history": "meta+v",
  "open emoji panel": "meta+.",
  "next virtual desktop": "meta+ctrl+right",
  "previous virtual desktop": "meta+ctrl+left",
};
// Ctrl+9 selects the last tab, so only the first eight have fixed positions.
const ordinalTabs = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
const spokenTabs = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const press = (text) => ({ action: "press", text });
function shortcut(text, platform) {
  if (platform === "win32" && Object.hasOwn(windowsKeys, text))
    return press(windowsKeys[text]);
  if (Object.hasOwn(navigation, text))
    return press(navigation[text][platform === "darwin" ? 0 : 1]);
  if (Object.hasOwn(keys, text)) return press(keys[text]);
  const relative =
    /^(?:go|switch) to (?:the )?((?:next|previous|last) tab)$/.exec(text);
  if (relative) return press(keys[relative[1]]);
  const tab = /^(?:(?:go|switch) to )?tab (?:number )?([1-8]|[a-z]+)$/.exec(text);
  if (tab) {
    const key = Number(tab[1]) || spokenTabs.indexOf(tab[1]) + 1;
    if (key) return press("primary+" + key);
  }
  const ordinal = /^(?:(?:go|switch) to (?:the )?)?([a-z]+) tab$/.exec(text);
  if (ordinal) {
    const key = ordinalTabs.indexOf(ordinal[1]) + 1;
    if (key) return press("primary+" + key);
  }
  const arrow = /^press (?:the )?(left|right|up|down) arrow(?: key)?$/.exec(
    text,
  );
  if (arrow) return press(arrow[1]);
  const scroll =
    /^scroll (up|down)(?: (a (?:little(?: bit)?|bit)(?: more)?|more|again|\d+))?$/.exec(
      text,
    );
  if (scroll) {
    const [, direction, amount] = scroll;
    const dy = amount?.startsWith("a ")
      ? 200
      : !amount || amount === "more" || amount === "again"
        ? 600
        : Number(amount);
    return { action: "scroll", dy: direction === "up" ? -dy : dy };
  }
  if (/^(?:right|double)[ -]click$/.test(text))
    return {
      action: text.startsWith("right") ? "right_click" : "double_click",
    };
  if (/^(?:take a |copy a )?screenshot$/.test(text))
    return { action: "copy_region", x: 0, y: 0, w: 1000, h: 1000 };
}
module.exports = { shortcut };

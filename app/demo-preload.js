// Used only by the opt-in demo window. No text events, page addresses,
// input values or arbitrary attribute strings cross the boundary.
const { ipcRenderer } = require("electron");
const forbidden =
  "form,input,textarea,select,[contenteditable],[role=textbox],[role=searchbox],[role=spinbutton],[autocomplete]";
const safe = new Set([
  "Next",
  "Previous",
  "Back",
  "Forward",
  "Home",
  "Menu",
  "Help",
  "Settings",
  "Close",
  "OK",
  "Open",
  "Cancel",
  "Search",
  "Filter",
  "Sort",
  "View",
  "More",
  "Continue",
  "Play",
  "Pause",
  "Refresh",
  "Details",
  "Options",
  "About",
  "Start",
  "Finish",
  "Done",
  "Save",
  "New",
  "Edit",
  "Copy",
  "Print",
  "Download",
]);
const navigation = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Tab",
  "PageUp",
  "PageDown",
  "Escape",
  "Enter",
]);
function permitted(e) {
  return (
    e.isTrusted &&
    e.target instanceof Element &&
    !e.target.closest(forbidden) &&
    !document.querySelector(
      "input[type=password],input[autocomplete=one-time-code]",
    ) &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey
  );
}
window.addEventListener(
  "click",
  (e) => {
    if (!permitted(e) || e.button !== 0 || !e.detail) return;
    const target = e.target.closest(
      "a[href],button,[role=button],[role=link],[role=tab],[role=menuitem]",
    );
    if (!target) return;
    const label = (
      target.getAttribute("aria-label") ||
      target.innerText ||
      ""
    ).trim();
    ipcRenderer.send("demo-action", "click", safe.has(label) ? label : "");
  },
  true,
);
window.addEventListener(
  "keydown",
  (e) => {
    if (
      !permitted(e) ||
      e.isComposing ||
      e.repeat ||
      !navigation.has(e.code) ||
      (e.shiftKey && e.code !== "Tab")
    )
      return;
    ipcRenderer.send("demo-action", "key", e.shiftKey ? "ShiftTab" : e.code);
  },
  true,
);

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateModel, modelTool, LocalCommands } = require("../app/commands");

test("AI recording schema matches the desktop driver's limits", () => {
  const fields = modelTool({}).parameters.properties.steps.items.properties;
  assert.equal(fields.seconds.type, "integer");
  assert.equal(fields.seconds.minimum, 1);
  assert.equal(fields.seconds.maximum, 15);
  for (const seconds of [0, 1.5, 16]) {
    assert.throws(() => validateModel([{ action: "record", seconds, effect: "none" }]));
  }
});

test("model aliases resolve to the same allowlisted app as voice commands", () => {
  const commands = new LocalCommands();
  for (const [name, target] of [
    ["Windows Explorer", "files"],
    ["Windows Settings", "settings"],
    ["Windows Calculator", "calculator"],
    ["Windows Notepad", "notepad"],
    ["Google Chrome browser", "chrome"],
  ]) {
    const [step] = validateModel([{ action: "open", text: name, effect: "none" }]);
    assert.equal(step.text, target);
    for (const verb of ["launch", "start", "open"]) {
      const spoken = commands.peek("Hey Airdrift, " + verb + " " + name);
      assert.deepEqual(spoken, { action: "open", text: target });
    }
  }
  for (const text of ["Windows Notepad and save", "Windows Calculator.exe"]) {
    assert.throws(() => validateModel([{ action: "open", text, effect: "none" }]));
  }
});

test("spoken tab numbers and folder requests stay local only for precise matches", () => {
  const commands = new LocalCommands();
  for (const [index, ordinal] of ["first","second","third","fourth","fifth","sixth","seventh","eighth"].entries()) {
    const step = commands.peek("switch to the " + ordinal + " tab");
    assert.deepEqual(step, { action: "press", text: "primary+" + (index + 1) });
  }
  assert.equal(commands.peek("Hey Airdrift, go to tab three").text, "primary+3");
  assert.equal(commands.peek("open my downloads directory").text, "downloads");
  for (const text of ["ninth tab","switch to tab nine","second tab and send","open Chrome directory","do not open downloads directory"])
    assert.equal(commands.peek(text), undefined);
});

test("precise tab and address commands stay local without swallowing extra steps", () => {
  const commands = new LocalCommands();
  for (const [phrase, text] of [
    ["switch to tab number eight", "primary+8"],
    ["go to the address bar", "primary+l"],
    ["create a new tab", "primary+t"],
    ["find in page", "primary+f"],
    ["last tab", "primary+9"],
  ]) assert.deepEqual(commands.peek(phrase), { action: "press", text });
  for (const phrase of ["tab 9", "tab number 9", "open another tab and search", "do not focus address bar"])
    assert.equal(commands.peek(phrase), undefined);
});

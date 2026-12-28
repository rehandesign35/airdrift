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

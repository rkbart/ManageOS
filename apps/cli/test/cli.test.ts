import assert from "node:assert/strict";
import test from "node:test";
import { program } from "../dist/index.js";

test("CLI exposes list and create commands", () => {
  const commands = program.commands.map((command) => command.name());
  assert.deepEqual(commands, ["list", "create", "validate", "export"]);
});

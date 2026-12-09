import assert from "node:assert/strict";
import test from "node:test";
import { getPreset, listPresets, resolveModules } from "../dist/index.js";
import { IndustryPresetSchema, ProjectConfigSchema } from "../dist/schema.js";

test("registry loads valid gym and salon presets", () => {
  assert.deepEqual(
    listPresets().map((preset) => preset.id),
    ["gym", "salon"],
  );
  for (const preset of listPresets())
    assert.equal(IndustryPresetSchema.safeParse(preset).success, true);
});

test("module selection includes required modules and dependencies", () => {
  assert.deepEqual(resolveModules(getPreset("gym"), ["classes"]), [
    "dashboard",
    "members",
    "plans",
    "memberships",
    "trainers",
    "classes",
  ]);
  assert.deepEqual(resolveModules(getPreset("salon"), ["appointments"]), [
    "dashboard",
    "clients",
    "services",
    "appointments",
    "staff",
  ]);
});

test("module selection rejects unknown modules", () => {
  assert.throws(
    () => resolveModules(getPreset("gym"), ["inventory"]),
    /Unknown module/,
  );
});

test("project configuration validates customization values", () => {
  const valid = {
    generatorVersion: "0.1.0",
    businessName: "Titan Gym",
    industry: "gym",
    primaryColor: "#123abc",
    currency: "PHP",
    modules: ["dashboard", "members"],
  };
  assert.equal(ProjectConfigSchema.safeParse(valid).success, true);
  assert.equal(
    ProjectConfigSchema.safeParse({ ...valid, primaryColor: "blue" }).success,
    false,
  );
});

test("industry resources use separate relational models and dashboard widgets map to modules", () => {
  const gym = getPreset("gym");
  const salon = getPreset("salon");
  assert.deepEqual(
    gym.resources.map((resource) => resource.model),
    [
      "Member",
      "MembershipPlan",
      "Membership",
      "Attendance",
      "Trainer",
      "FitnessClass",
      "Payment",
    ],
  );
  assert.deepEqual(
    salon.resources.map((resource) => resource.model),
    ["Client", "Service", "Staff", "Appointment", "Payment", "InventoryItem"],
  );
  for (const preset of [gym, salon])
    for (const widget of preset.dashboardWidgets)
      assert.ok(preset.modules.some((module) => module.id === widget.module));
});

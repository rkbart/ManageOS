import assert from "node:assert/strict";
import { industry } from "../src/generated/industry.js";
import { project } from "../src/generated/project.js";
import { moduleEnabled } from "../src/lib/modules.js";
import {
  getRecord,
  listRecords,
  removeRecord,
  saveRecord,
} from "../src/lib/records.js";

const created = new Map<string, string>();
const baseTime = new Date(Date.now() + 10 * 24 * 60 * 60_000);

function inputFor(resource: (typeof industry.resources)[number]): FormData {
  const data = new FormData();
  for (const field of resource.fields) {
    if (field.relation) {
      const relatedId = created.get(field.relation);
      assert.ok(
        relatedId,
        `Create ${field.relation} before ${resource.module}`,
      );
      data.set(field.name, relatedId);
    } else if (field.type === "select")
      data.set(field.name, field.options?.[0] ?? "");
    else if (field.type === "email")
      data.set(field.name, `manageos-${resource.module}@example.test`);
    else if (field.type === "number")
      data.set(field.name, field.name.endsWith("Cents") ? "12.34" : "2");
    else if (field.type === "date")
      data.set(field.name, baseTime.toISOString().slice(0, 10));
    else if (field.type === "datetime-local")
      data.set(
        field.name,
        new Date(baseTime.getTime() + 60 * 60_000).toISOString().slice(0, 16),
      );
    else if (field.type === "textarea")
      data.set(field.name, "ManageOS CRUD verification");
    else data.set(field.name, `ManageOS ${resource.singular} ${field.name}`);
  }
  data.set("moduleId", resource.module);
  return data;
}

async function main() {
  const resources = industry.resources.filter((resource) =>
    moduleEnabled(resource.module),
  );
  for (const resource of resources) {
    const data = inputFor(resource);
    await saveRecord(resource.module, data);
    const rows = await listRecords(resource.module);
    const candidate = rows.find((row) =>
      resource.fields.every((field) => {
        const entered = data.get(field.name);
        if (field.relation || field.type === "select")
          return String(row[field.name]) === String(entered);
        if (field.name.endsWith("Cents"))
          return Number(row[field.name]) === Math.round(Number(entered) * 100);
        if (field.type === "date" || field.type === "datetime-local")
          return row[field.name] instanceof Date;
        if (field.type === "number")
          return Number(row[field.name]) === Number(entered);
        if (field.type === "email")
          return String(row[field.name]) === String(entered).toLowerCase();
        return String(row[field.name]) === String(entered).trim();
      }),
    );
    assert.ok(candidate, `Create persisted ${resource.title}`);
    assert.equal(typeof candidate.id, "string");
    const recordId = String(candidate.id);
    created.set(resource.module, recordId);
    assert.ok(
      await getRecord(resource.module, recordId),
      `Read ${resource.title}`,
    );

    const updated = inputFor(resource);
    const firstText = resource.fields.find((field) => field.type === "text");
    if (firstText) updated.set(firstText.name, `Edited ${resource.singular}`);
    updated.set("recordId", recordId);
    await saveRecord(resource.module, updated);
    const changed = await getRecord(resource.module, recordId);
    assert.ok(changed, `Update ${resource.title}`);
    if (firstText)
      assert.equal(changed[firstText.name], `Edited ${resource.singular}`);
  }
  for (const resource of [...resources].reverse()) {
    const id = created.get(resource.module);
    if (!id) continue;
    await removeRecord(resource.module, id);
    assert.equal(
      await getRecord(resource.module, id),
      null,
      `Delete ${resource.title}`,
    );
  }
  console.log(
    `Create, read, update, and delete workflows passed for ${project.industry} resources.`,
  );
}

main();

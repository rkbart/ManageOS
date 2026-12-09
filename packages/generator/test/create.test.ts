import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import JSZip from "jszip";
import {
  createProject,
  exportProject,
  validateProject,
} from "../dist/index.js";

test("creates complete independent gym and salon source trees", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "manageos-"));
  try {
    const gym = await createProject({
      targetDir: path.join(root, "gym"),
      businessName: "Titan Gym",
      industry: "gym",
      modules: ["classes"],
      currency: "PHP",
      themePreset: "forest",
    });
    const salon = await createProject({
      targetDir: path.join(root, "salon"),
      businessName: "Bella Salon",
      industry: "salon",
      modules: ["appointments", "inventory"],
      themePreset: "orchid",
      colorMode: "dark",
    });
    const gymConfig = JSON.parse(
      await readFile(path.join(gym, "manageos.json"), "utf8"),
    ) as {
      modules: string[];
      industry: string;
      currency: string;
      themePreset: string;
      primaryColor: string;
    };
    const salonConfig = JSON.parse(
      await readFile(path.join(salon, "manageos.json"), "utf8"),
    ) as {
      modules: string[];
      industry: string;
      themePreset: string;
      colorMode: string;
    };
    assert.equal(gymConfig.industry, "gym");
    assert.ok(gymConfig.modules.includes("trainers"));
    assert.equal(gymConfig.currency, "PHP");
    assert.equal(gymConfig.themePreset, "forest");
    assert.equal(gymConfig.primaryColor, "#2f7a52");
    assert.equal(salonConfig.industry, "salon");
    assert.ok(salonConfig.modules.includes("staff"));
    assert.equal(salonConfig.themePreset, "orchid");
    assert.equal(salonConfig.colorMode, "dark");
    assert.match(
      await readFile(path.join(gym, "prisma/schema.prisma"), "utf8"),
      /model Membership/,
    );
    const gymSchema = await readFile(path.join(gym, "prisma/schema.prisma"), "utf8");
    const salonSchema = await readFile(
      path.join(salon, "prisma/schema.prisma"),
      "utf8",
    );
    assert.doesNotMatch(gymSchema, /model Client/);
    assert.doesNotMatch(gymSchema, /model Attendance/);
    assert.doesNotMatch(gymSchema, /model Payment/);
    assert.match(salonSchema, /model Appointment/);
    assert.doesNotMatch(salonSchema, /model Member\s/);
    assert.match(salonSchema, /model InventoryItem/);
    assert.doesNotMatch(salonSchema, /model Payment/);
    assert.doesNotMatch(salonSchema, /\bPayment\[\]/);
    assert.match(
      await readFile(path.join(gym, "README.md"), "utf8"),
      /Titan Gym/,
    );
    assert.equal((await validateProject(gym)).valid, true);
    assert.equal((await validateProject(salon)).valid, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects non-empty outputs and reports incomplete projects", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "manageos-existing-"));
  try {
    await writeFile(path.join(root, "keep.txt"), "preserve this file");
    await assert.rejects(
      createProject({
        targetDir: root,
        businessName: "Example",
        industry: "gym",
      }),
      /not empty/,
    );
    const result = await validateProject(root);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((error) => error.includes("manageos.json")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("exports a ZIP that omits local secrets and database files", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "manageos-export-"));
  try {
    const project = await createProject({
      targetDir: path.join(root, "studio"),
      businessName: "Studio",
      industry: "salon",
    });
    await writeFile(path.join(project, ".env"), "AUTH_SECRET=private\n");
    await writeFile(path.join(project, "dev.db"), "private database");
    const archivePath = await exportProject(
      project,
      path.join(root, "studio.zip"),
    );
    const archive = await JSZip.loadAsync(await readFile(archivePath));
    assert.ok(archive.file("studio/.env.example"));
    assert.ok(archive.file("studio/prisma/schema.prisma"));
    assert.equal(archive.file("studio/.env"), null);
    assert.equal(archive.file("studio/dev.db"), null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

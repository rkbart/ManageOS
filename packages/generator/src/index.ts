import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import {
  ProjectConfigSchema,
  getPreset,
  resolveModules,
  type IndustryId,
  type ProjectConfig,
} from "@manageos/config";

export interface CreateProjectOptions {
  targetDir: string;
  businessName: string;
  industry: IndustryId;
  primaryColor?: string;
  currency?: string;
  themePreset?: ProjectConfig["themePreset"];
  colorMode?: ProjectConfig["colorMode"];
  modules?: string[];
}

const templateRoot = fileURLToPath(new URL("../../templates", import.meta.url));
const themePrimaryColors = {
  midnight: "#536dfe",
  forest: "#2f7a52",
  orchid: "#8b5cf6",
} as const;

function moduleList(presetId: IndustryId, requested?: string[]): string[] {
  const preset = getPreset(presetId);
  const selected = requested ?? preset.modules.map((module) => module.id);
  return resolveModules(preset, selected);
}

function selectedModels(industry: IndustryId, modules: string[]): Set<string> {
  const preset = getPreset(industry);
  return new Set([
    "User",
    ...preset.resources
      .filter((resource) => modules.includes(resource.module))
      .map((resource) => resource.model),
  ]);
}

async function schemaFor(
  industry: IndustryId,
  modules: string[],
): Promise<string> {
  const source = await readFile(
    path.join(templateRoot, "industries", industry, "schema.prisma"),
    "utf8",
  );
  const firstModelAt = source.search(/^model\s+/m);
  if (firstModelAt < 0)
    throw new Error(`No data models found in the ${industry} schema template.`);
  const header = source.slice(0, firstModelAt).trimEnd();
  const models = new Map<string, string>();
  for (const match of source
    .slice(firstModelAt)
    .matchAll(/^model\s+(\w+)\s+\{[\s\S]*?^\}/gm))
    models.set(match[1]!, match[0].trim());
  const selected = selectedModels(industry, modules);
  for (const model of selected)
    if (!models.has(model))
      throw new Error(`The ${industry} schema has no model named ${model}.`);
  const selectedModelDefinitions = [...selected].map((model) => {
    const definition = models.get(model)!;
    const lines = definition.split("\n").filter((line) => {
      const field = line.match(/^\s+\w+\s+(\w+)(?:\[\]|\?)?(?:\s|$)/);
      return !(field && models.has(field[1]!) && !selected.has(field[1]!));
    });
    return lines.join("\n");
  });
  return `${header}\n\n${selectedModelDefinitions.join("\n\n")}\n`;
}

async function migrationFor(
  industry: IndustryId,
  modules: string[],
): Promise<string> {
  const source = await readFile(
    path.join(templateRoot, "industries", industry, "migration.sql"),
    "utf8",
  );
  const selected = selectedModels(industry, modules);
  const statements = source
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
  const included = statements.filter((statement) => {
    const table = statement.match(/^CREATE TABLE "([^"]+)"/)?.[1];
    if (table) return selected.has(table);
    const index = statement.match(/^CREATE (?:UNIQUE )?INDEX "([^"]+)"/)?.[1];
    return Boolean(
      index &&
      [...selected].some(
        (model) =>
          index === `${model}_email_key` || index.startsWith(`${model}_`),
      ),
    );
  });
  const expectedTables = selected.size;
  if (
    included.filter((statement) => statement.startsWith("CREATE TABLE"))
      .length !== expectedTables
  )
    throw new Error(
      `The ${industry} migration is missing a selected model table.`,
    );
  return `${included.map((statement) => `${statement};`).join("\n")}\n`;
}

export async function createProject(
  options: CreateProjectOptions,
): Promise<string> {
  const preset = getPreset(options.industry);
  const themePreset = options.themePreset ?? "studio";
  const config = ProjectConfigSchema.parse({
    generatorVersion: "0.1.0",
    businessName: options.businessName,
    industry: options.industry,
    primaryColor:
      options.primaryColor ??
      (themePreset === "studio"
        ? preset.theme.primaryColor
        : themePrimaryColors[themePreset]),
    currency: (options.currency ?? preset.theme.currency).toUpperCase(),
    themePreset,
    colorMode: options.colorMode ?? "light",
    modules: moduleList(options.industry, options.modules),
  });
  const target = path.resolve(options.targetDir);
  await mkdir(target, { recursive: true });
  const existing = await readdir(target);
  if (existing.length > 0)
    throw new Error(`Output directory is not empty: ${target}`);

  await cp(path.join(templateRoot, "app"), target, { recursive: true });
  const industryTemplate = path.join(
    templateRoot,
    "industries",
    config.industry,
  );
  const packageJsonPath = path.join(target, "package.json");
  const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8")) as {
    name: string;
  };
  packageJson.name =
    config.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "manageos-business-app";
  await writeFile(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
  await mkdir(path.join(target, "src", "generated"), { recursive: true });
  await mkdir(
    path.join(target, "prisma", "migrations", "20261209120000_initial"),
    { recursive: true },
  );
  await writeFile(
    path.join(target, "prisma", "schema.prisma"),
    await schemaFor(config.industry, config.modules),
  );
  await writeFile(
    path.join(target, "src", "lib", "dashboard.ts"),
    await readFile(path.join(industryTemplate, "dashboard.ts")),
  );
  await writeFile(
    path.join(target, "src", "lib", "industry-workflows.ts"),
    await readFile(path.join(industryTemplate, "industry-workflows.ts")),
  );
  await writeFile(
    path.join(target, "prisma", "migrations", "migration_lock.toml"),
    'provider = "sqlite"\n',
  );
  await writeFile(
    path.join(
      target,
      "prisma",
      "migrations",
      "20261209120000_initial",
      "migration.sql",
    ),
    await migrationFor(config.industry, config.modules),
  );
  await writeFile(
    path.join(target, "manageos.json"),
    `${JSON.stringify(config, null, 2)}\n`,
    { flag: "wx" },
  );
  await writeFile(
    path.join(target, "src", "generated", "project.ts"),
    `export const project = ${JSON.stringify(config, null, 2)} as const;\n`,
  );
  await writeFile(
    path.join(target, "src", "generated", "industry.ts"),
    `import type { IndustryPresetData } from "@/lib/industry-types";\n\nexport const industry: IndustryPresetData = ${JSON.stringify(preset, null, 2)};\n`,
  );
  await writeFile(
    path.join(target, ".env.example"),
    `DATABASE_URL="file:./dev.db"\nAUTH_SECRET="replace-this-with-at-least-32-random-characters"\nADMIN_NAME="${config.businessName.replaceAll('"', "")} Admin"\nADMIN_EMAIL="admin@example.com"\nADMIN_PASSWORD="replace-with-a-unique-password-of-12-or-more-characters"\n`,
  );
  await writeFile(
    path.join(target, "README.md"),
    projectReadme(config, preset.displayName),
  );
  return target;
}

function projectReadme(config: ProjectConfig, displayName: string): string {
  return `# ${config.businessName}\n\nA standalone ${displayName.toLowerCase()} management application generated by ManageOS ${config.generatorVersion}. Its source is independent and can be edited directly.\n\n## Run locally\n\nRequirements: Node.js 20.19 or newer.\n\n1. Install dependencies: \`npm install\`.\n2. Copy \`.env.example\` to \`.env\`. Set \`AUTH_SECRET\` to a random value of at least 32 characters and \`ADMIN_PASSWORD\` to a unique password of at least 12 characters.\n3. Initialize SQLite and create the administrator: \`npm run db:setup\`.\n4. Start the application: \`npm run dev\`.\n5. Open http://localhost:3000 and sign in with \`ADMIN_EMAIL\` and \`ADMIN_PASSWORD\`.\n\nTo create more staff accounts, sign in as an administrator and open Team access.\n\n## Database\n\nSQLite is stored in \`dev.db\`. The checked-in migration creates the industry-specific relational schema. Run \`npm run db:migrate\` to apply migrations and \`npm run db:seed\` to ensure the initial administrator and sample business records exist. Monetary values are stored as integer minor units.\n\n## Included configuration\n\n- Industry: ${displayName}\n- Modules: ${config.modules.join(", ")}\n- Currency: ${config.currency}\n- Theme: ${config.themePreset} (${config.colorMode})\n- Primary color: ${config.primaryColor}\n\nGenerated configuration is in \`manageos.json\` and \`src/generated/\`. Change the source directly; no generator runtime is required.\n`;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export async function validateProject(
  projectDir: string,
): Promise<ValidationResult> {
  const root = path.resolve(projectDir);
  const errors: string[] = [];
  let config: ProjectConfig | undefined;
  try {
    const raw: unknown = JSON.parse(
      await readFile(path.join(root, "manageos.json"), "utf8"),
    );
    const parsed = ProjectConfigSchema.safeParse(raw);
    if (!parsed.success)
      errors.push(
        ...parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    else {
      const validatedConfig = parsed.data;
      config = validatedConfig;
      const expected = moduleList(
        validatedConfig.industry,
        validatedConfig.modules,
      );
      if (
        expected.length !== validatedConfig.modules.length ||
        expected.some(
          (module, index) => module !== validatedConfig.modules[index],
        )
      )
        errors.push("modules: invalid modules or missing dependencies");
    }
  } catch (error) {
    errors.push(
      error instanceof Error
        ? `manageos.json: ${error.message}`
        : "manageos.json could not be read",
    );
  }
  const required = [
    "package.json",
    "README.md",
    ".env.example",
    "src/app/layout.tsx",
    "src/app/actions.ts",
    "src/lib/auth.ts",
    "src/lib/modules.ts",
    "src/lib/industry-types.ts",
    "src/lib/model.ts",
    "src/lib/records.ts",
    "src/lib/dashboard.ts",
    "src/lib/industry-workflows.ts",
    "prisma.config.ts",
    "prisma/schema.prisma",
    "prisma/seed.ts",
    "prisma/migrations/migration_lock.toml",
    "src/generated/project.ts",
    "src/generated/industry.ts",
  ];
  for (const file of required) {
    try {
      await readFile(path.join(root, file));
    } catch {
      errors.push(`missing required file: ${file}`);
    }
  }
  if (config) {
    const expectedModels = selectedModels(config.industry, config.modules);
    try {
      const schema = await readFile(
        path.join(root, "prisma", "schema.prisma"),
        "utf8",
      );
      const schemaModels = new Set(
        [...schema.matchAll(/^model\s+(\w+)\s+\{/gm)].map((match) => match[1]!),
      );
      if (
        schemaModels.size !== expectedModels.size ||
        [...expectedModels].some((model) => !schemaModels.has(model))
      )
        errors.push(
          "prisma/schema.prisma: models do not match the selected industry modules",
        );
    } catch {
      // The required-file check above reports a missing schema.
    }
    const migration = path.join(
      root,
      "prisma",
      "migrations",
      "20261209120000_initial",
      "migration.sql",
    );
    try {
      const migrationSql = await readFile(migration, "utf8");
      const migrationTables = new Set(
        [...migrationSql.matchAll(/^CREATE TABLE "([^"]+)"/gm)].map(
          (match) => match[1]!,
        ),
      );
      if (
        migrationTables.size !== expectedModels.size ||
        [...expectedModels].some((model) => !migrationTables.has(model))
      )
        errors.push(
          "initial migration: tables do not match the selected industry modules",
        );
    } catch {
      errors.push("missing required initial migration");
    }
  }
  return { valid: errors.length === 0, errors };
}

const excludedDirectories = new Set([
  "node_modules",
  ".next",
  ".git",
  "coverage",
]);
const excludedFiles = new Set(["dev.db", "dev.db-journal"]);

async function addDirectoryToZip(
  zip: JSZip,
  root: string,
  current: string,
): Promise<void> {
  for (const entry of await readdir(current, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
    if (
      entry.isFile() &&
      (excludedFiles.has(entry.name) ||
        entry.name.endsWith(".db") ||
        (entry.name.startsWith(".env") && entry.name !== ".env.example"))
    )
      continue;
    const fullPath = path.join(current, entry.name);
    const relativePath = path
      .relative(root, fullPath)
      .split(path.sep)
      .join("/");
    if (entry.isDirectory()) await addDirectoryToZip(zip, root, fullPath);
    else if (entry.isFile()) zip.file(relativePath, await readFile(fullPath));
  }
}

export async function exportProject(
  projectDir: string,
  outputFile?: string,
): Promise<string> {
  const root = path.resolve(projectDir);
  const result = await validateProject(root);
  if (!result.valid)
    throw new Error(
      `Cannot export invalid project:\n${result.errors.join("\n")}`,
    );
  const destination = path.resolve(outputFile ?? `${root}.zip`);
  await mkdir(path.dirname(destination), { recursive: true });
  const zip = new JSZip();
  const contents = zip.folder(path.basename(root)) ?? zip;
  await addDirectoryToZip(contents, root, root);
  const archive = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  await writeFile(destination, archive, { flag: "wx" });
  return destination;
}

#!/usr/bin/env node
import { Command, Option } from "commander";
import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPreset, listPresets, type IndustryId } from "@manageos/config";
import {
  createProject,
  exportProject,
  validateProject,
} from "@manageos/generator";

export const program = new Command()
  .name("bizgen")
  .description("Generate independent business management applications")
  .version("0.1.0");

program
  .command("list")
  .description("List available industry presets")
  .action(() => {
    for (const preset of listPresets())
      console.log(
        `${preset.id.padEnd(8)} ${preset.displayName} — ${preset.defaultAppName}`,
      );
  });

program
  .command("create <project-name>")
  .description("Create a business application project")
  .addOption(
    new Option("-i, --industry <industry>", "Industry preset")
      .choices(["gym", "salon"])
      .makeOptionMandatory(),
  )
  .option(
    "-b, --business-name <name>",
    "Business name (defaults to project name)",
  )
  .option(
    "-o, --output <directory>",
    "Output directory (defaults to project name)",
  )
  .option("--color <hex>", "Primary theme color")
  .option("--currency <code>", "ISO currency code")
  .option(
    "--theme <preset>",
    "Visual theme preset (studio, midnight, forest, orchid)",
  )
  .option("--mode <mode>", "Initial color mode (light or dark)")
  .option("--modules <list>", "Comma separated optional module IDs")
  .action(
    async (
      projectName: string,
      options: {
        industry: IndustryId;
        businessName?: string;
        output?: string;
        color?: string;
        currency?: string;
        theme?: "studio" | "midnight" | "forest" | "orchid";
        mode?: "light" | "dark";
        modules?: string;
      },
    ) => {
      try {
        const preset = getPreset(options.industry);
        const targetDir = await createProject({
          targetDir: options.output ?? projectName,
          businessName: options.businessName ?? projectName,
          industry: options.industry,
          primaryColor: options.color,
          currency: options.currency?.toUpperCase(),
          themePreset: options.theme,
          colorMode: options.mode,
          modules: options.modules
            ?.split(",")
            .map((module) => module.trim())
            .filter(Boolean),
        });
        console.log(`Created ${preset.displayName} project at ${targetDir}`);
      } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
      }
    },
  );

program
  .command("validate <project-directory>")
  .description(
    "Validate a generated project's configuration and required files",
  )
  .action(async (directory: string) => {
    const result = await validateProject(directory);
    if (!result.valid) {
      console.error(
        `Project validation failed:\n${result.errors.map((error) => `- ${error}`).join("\n")}`,
      );
      process.exitCode = 1;
      return;
    }
    console.log(`Project is valid: ${directory}`);
  });

program
  .command("export <project-directory>")
  .description("Export a generated project as a ZIP archive")
  .option(
    "-o, --output <file>",
    "ZIP file path (defaults to <project-directory>.zip)",
  )
  .action(async (directory: string, options: { output?: string }) => {
    try {
      console.log(`Exported ${await exportProject(directory, options.output)}`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  });

const invocation = process.argv[1] ? path.resolve(process.argv[1]) : "";
let realInvocation = invocation;
try {
  realInvocation = realpathSync(invocation);
} catch {
  /* A missing entry path is not the CLI entrypoint. */
}
if (
  invocation === fileURLToPath(import.meta.url) ||
  realInvocation === fileURLToPath(import.meta.url)
)
  await program.parseAsync();

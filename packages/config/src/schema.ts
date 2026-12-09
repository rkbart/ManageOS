import { z } from "zod";

export const IndustryIdSchema = z.enum(["gym", "salon"]);
export type IndustryId = z.infer<typeof IndustryIdSchema>;

export const ModuleSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  name: z.string().min(1),
  description: z.string().min(1),
  required: z.boolean().default(false),
  dependencies: z.array(z.string()).default([]),
});

export const DashboardWidgetSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  title: z.string().min(1),
  metric: z.string().min(1),
  module: z.string(),
  visualization: z.enum(["stat", "line", "bar", "table"]),
});

export const NavigationItemSchema = z.object({
  label: z.string().min(1),
  href: z.string().startsWith("/"),
  module: z.string(),
});

export const ResourceFieldSchema = z.object({
  name: z.string().regex(/^[a-z][a-zA-Z0-9]*$/),
  label: z.string().min(1),
  type: z.enum([
    "text",
    "email",
    "tel",
    "number",
    "date",
    "datetime-local",
    "select",
    "textarea",
  ]),
  required: z.boolean().optional(),
  options: z.array(z.string()).optional(),
  relation: z.string().optional(),
});

export const ResourceSchema = z.object({
  module: z.string(),
  title: z.string().min(1),
  singular: z.string().min(1),
  model: z.string().regex(/^[A-Z][a-zA-Z0-9]*$/),
  fields: z.array(ResourceFieldSchema).min(1),
});

export const IndustryPresetSchema = z
  .object({
    id: IndustryIdSchema,
    displayName: z.string().min(1),
    defaultAppName: z.string().min(1),
    terminology: z.object({
      customer: z.string().min(1),
      service: z.string().min(1),
      staff: z.string().min(1),
    }),
    navigation: z.array(NavigationItemSchema).min(1),
    dashboardWidgets: z.array(DashboardWidgetSchema).min(1),
    modules: z.array(ModuleSchema).min(1),
    resources: z.array(ResourceSchema).min(1),
    theme: z.object({
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      currency: z.string().length(3),
    }),
    models: z
      .array(
        z.object({
          name: z.string().min(1),
          fields: z.array(z.string().min(1)).min(1),
        }),
      )
      .min(1),
    workflows: z.array(z.string().min(1)).min(1),
  })
  .superRefine((preset, context) => {
    const ids = new Set(preset.modules.map((module) => module.id));
    const resourceModules = new Set<string>();
    const modelNames = new Set<string>();
    for (const resource of preset.resources) {
      if (!ids.has(resource.module))
        context.addIssue({
          code: "custom",
          path: ["resources", resource.module],
          message: `Unknown module: ${resource.module}`,
        });
      if (resourceModules.has(resource.module))
        context.addIssue({
          code: "custom",
          path: ["resources", resource.module],
          message: `Duplicate resource for module: ${resource.module}`,
        });
      resourceModules.add(resource.module);
      if (modelNames.has(resource.model))
        context.addIssue({
          code: "custom",
          path: ["resources", resource.model],
          message: `Duplicate data model: ${resource.model}`,
        });
      modelNames.add(resource.model);
    }
    const seen = new Set<string>();
    for (const module of preset.modules) {
      if (seen.has(module.id))
        context.addIssue({
          code: "custom",
          path: ["modules"],
          message: `Duplicate module: ${module.id}`,
        });
      seen.add(module.id);
      for (const dependency of module.dependencies) {
        if (!ids.has(dependency))
          context.addIssue({
            code: "custom",
            path: ["modules", module.id, "dependencies"],
            message: `Unknown dependency: ${dependency}`,
          });
        if (dependency === module.id)
          context.addIssue({
            code: "custom",
            path: ["modules", module.id, "dependencies"],
            message: "A module cannot depend on itself",
          });
      }
    }
    for (const item of [
      ...preset.navigation.map((entry) => ({
        module: entry.module,
        path: "navigation",
      })),
      ...preset.dashboardWidgets.map((entry) => ({
        module: entry.module,
        path: "dashboardWidgets",
      })),
    ]) {
      if (!ids.has(item.module))
        context.addIssue({
          code: "custom",
          path: [item.path],
          message: `Unknown module reference: ${item.module}`,
        });
    }
    for (const resource of preset.resources)
      for (const field of resource.fields) {
        if (field.relation && !resourceModules.has(field.relation))
          context.addIssue({
            code: "custom",
            path: ["resources", resource.module, field.name],
            message: `Unknown resource relation: ${field.relation}`,
          });
        if (
          field.type === "select" &&
          !field.relation &&
          !field.options?.length
        )
          context.addIssue({
            code: "custom",
            path: ["resources", resource.module, field.name],
            message: "Select fields require options or a resource relation",
          });
        if (
          field.relation &&
          !preset.modules
            .find((module) => module.id === resource.module)
            ?.dependencies.includes(field.relation)
        )
          context.addIssue({
            code: "custom",
            path: ["resources", resource.module, field.name],
            message: `Module ${resource.module} must depend on related module ${field.relation}`,
          });
      }
  });

export const ProjectConfigSchema = z
  .object({
    generatorVersion: z.string().min(1),
    businessName: z.string().trim().min(1).max(80),
    industry: IndustryIdSchema,
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    currency: z.string().regex(/^[A-Z]{3}$/),
    themePreset: z
      .enum(["studio", "midnight", "forest", "orchid"])
      .default("studio"),
    colorMode: z.enum(["light", "dark"]).default("light"),
    modules: z.array(z.string()).min(1),
  })
  .superRefine((config, context) => {
    if (new Set(config.modules).size !== config.modules.length)
      context.addIssue({
        code: "custom",
        path: ["modules"],
        message: "Modules must not contain duplicates",
      });
  });

export type IndustryPreset = z.infer<typeof IndustryPresetSchema>;
export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

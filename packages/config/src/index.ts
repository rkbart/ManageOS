import { gymPreset } from "./presets/gym.js";
import { salonPreset } from "./presets/salon.js";
import {
  IndustryPresetSchema,
  type IndustryId,
  type IndustryPreset,
} from "./schema.js";

const presets: Record<IndustryId, IndustryPreset> = {
  gym: IndustryPresetSchema.parse(gymPreset),
  salon: IndustryPresetSchema.parse(salonPreset),
};

export {
  IndustryPresetSchema,
  ProjectConfigSchema,
  IndustryIdSchema,
  ModuleSchema,
  DashboardWidgetSchema,
} from "./schema.js";
export type { IndustryId, IndustryPreset, ProjectConfig } from "./schema.js";

export function listPresets(): IndustryPreset[] {
  return Object.values(presets);
}

export function getPreset(id: IndustryId): IndustryPreset {
  return presets[id];
}

export function resolveModules(
  preset: IndustryPreset,
  requested: string[],
): string[] {
  const modules = new Map(preset.modules.map((module) => [module.id, module]));
  const selected = new Set<string>();
  const visiting = new Set<string>();
  const visit = (id: string): void => {
    const module = modules.get(id);
    if (!module) throw new Error(`Unknown module "${id}" for ${preset.id}`);
    if (visiting.has(id))
      throw new Error(`Module dependency cycle detected at "${id}"`);
    if (selected.has(id)) return;
    visiting.add(id);
    for (const dependency of module.dependencies) visit(dependency);
    visiting.delete(id);
    selected.add(id);
  };
  for (const module of preset.modules) if (module.required) visit(module.id);
  for (const id of requested) visit(id);
  return preset.modules
    .filter((module) => selected.has(module.id))
    .map((module) => module.id);
}

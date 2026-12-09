import { project } from "@/generated/project";

export function moduleEnabled(moduleId: string): boolean {
  return (project.modules as readonly string[]).includes(moduleId);
}

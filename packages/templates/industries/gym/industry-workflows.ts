import { project } from "@/generated/project";
import { modelDelegate } from "@/lib/model";
import type { RecordRow } from "@/lib/records";

export async function beforeList(moduleId: string): Promise<void> {
  if (moduleId === "memberships" && project.modules.includes("memberships")) {
    await modelDelegate("Membership").updateMany({
      where: { status: "active", expiresAt: { lt: new Date() } },
      data: { status: "expired" },
    });
  }
}

export async function beforeSave(
  resource: { model: string },
  data: RecordRow,
  _currentId?: string,
): Promise<void> {
  if (
    resource.model === "Membership" &&
    data.expiresAt instanceof Date &&
    data.startsAt instanceof Date &&
    data.expiresAt < data.startsAt
  ) {
    throw new Error(
      "Expiration must be on or after the membership start date.",
    );
  }
}

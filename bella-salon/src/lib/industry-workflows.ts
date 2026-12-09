import { modelDelegate } from "@/lib/model";
import type { RecordRow } from "@/lib/records";

export async function beforeList(_moduleId: string): Promise<void> {}

export async function beforeSave(
  resource: { model: string },
  data: RecordRow,
  currentId?: string,
): Promise<void> {
  if (resource.model !== "Appointment") return;
  const startsAt = data.startsAt;
  const staffId = data.staffId;
  const clientId = data.clientId;
  const serviceId = data.serviceId;
  if (
    !(startsAt instanceof Date) ||
    typeof staffId !== "string" ||
    typeof clientId !== "string" ||
    typeof serviceId !== "string"
  )
    throw new Error(
      "Choose a valid client, service, stylist, and appointment time.",
    );
  const staff = await modelDelegate("Staff").findUnique({
    where: { id: staffId },
    select: { active: true },
  });
  if (staff?.active !== true) throw new Error("Choose an active stylist.");
  const service = await modelDelegate("Service").findUnique({
    where: { id: serviceId },
    select: { durationMinutes: true },
  });
  if (!service || typeof service.durationMinutes !== "number")
    throw new Error("Choose an available service.");
  const endTime = startsAt.getTime() + service.durationMinutes * 60_000;
  const nearby = await modelDelegate("Appointment").findMany({
    where: {
      status: { not: "cancelled" },
      startsAt: {
        gte: new Date(startsAt.getTime() - 24 * 60 * 60_000),
        lte: new Date(endTime),
      },
      OR: [{ staffId }, { clientId }],
    },
    include: { service: { select: { durationMinutes: true } } },
  });
  const conflict = nearby.some((appointment) => {
    if (appointment.id === currentId || !(appointment.startsAt instanceof Date))
      return false;
    const relatedService = appointment.service as Record<string, unknown>;
    if (typeof relatedService.durationMinutes !== "number") return true;
    const existingStart = appointment.startsAt.getTime();
    const existingEnd = existingStart + relatedService.durationMinutes * 60_000;
    return startsAt.getTime() < existingEnd && existingStart < endTime;
  });
  if (conflict)
    throw new Error(
      "That stylist or client already has an appointment during this time.",
    );
}

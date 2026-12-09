import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma-client/client.js";
import { project } from "../src/generated/project.js";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  }),
});
type SeedRow = Record<string, unknown>;
interface SeedDelegate {
  findFirst(args: { where: SeedRow }): Promise<SeedRow | null>;
  create(args: { data: SeedRow }): Promise<SeedRow>;
}
const delegates = prisma as unknown as Record<string, SeedDelegate>;
const enabled = (moduleId: string): boolean =>
  (project.modules as readonly string[]).includes(moduleId);

function delegate(model: string): SeedDelegate {
  const value = delegates[`${model[0]!.toLowerCase()}${model.slice(1)}`];
  if (!value) throw new Error(`Seed model ${model} is not enabled.`);
  return value;
}

async function ensure(
  model: string,
  where: SeedRow,
  data: SeedRow,
): Promise<SeedRow> {
  const table = delegate(model);
  return (await table.findFirst({ where })) ?? table.create({ data });
}

async function main() {
  const name = process.env.ADMIN_NAME?.trim() || "ManageOS Admin";
  const email =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < 12)
    throw new Error(
      "Set ADMIN_PASSWORD to a unique password with at least 12 characters before seeding.",
    );
  const existing = await prisma.user.findUnique({ where: { email } });
  const userData = {
    name,
    email,
    passwordHash: await hashPassword(password),
    role: "ADMIN",
  };
  if (existing)
    await prisma.user.update({
      where: { id: existing.id },
      data: { name, role: "ADMIN" },
    });
  else await prisma.user.create({ data: userData });

  const now = new Date();
  const industryId: string = project.industry;
  if (industryId === "gym") {
    const member = enabled("members")
      ? await ensure(
          "Member",
          { email: "jordan.lee@example.test" },
          {
            name: "Jordan Lee",
            email: "jordan.lee@example.test",
            phone: "+1 555 010 1010",
            status: "active",
          },
        )
      : undefined;
    const plan = enabled("plans")
      ? await ensure(
          "MembershipPlan",
          { name: "All access · monthly" },
          { name: "All access · monthly", priceCents: 5900, durationDays: 30 },
        )
      : undefined;
    if (member && plan && enabled("memberships"))
      await ensure(
        "Membership",
        { memberId: member.id, status: "active" },
        {
          memberId: member.id,
          planId: plan.id,
          startsAt: now,
          expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60_000),
          status: "active",
        },
      );
    if (member && enabled("attendance"))
      await ensure(
        "Attendance",
        {
          memberId: member.id,
          checkedInAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          },
        },
        { memberId: member.id, checkedInAt: now },
      );
    const trainer = enabled("trainers")
      ? await ensure(
          "Trainer",
          { email: "alex.morgan@example.test" },
          {
            name: "Alex Morgan",
            email: "alex.morgan@example.test",
            specialty: "Strength",
          },
        )
      : undefined;
    if (trainer && enabled("classes"))
      await ensure(
        "FitnessClass",
        { name: "Strength circuit" },
        {
          name: "Strength circuit",
          trainerId: trainer.id,
          startsAt: new Date(now.getTime() + 2 * 60 * 60_000),
          capacity: 12,
        },
      );
    if (member && enabled("payments"))
      await ensure(
        "Payment",
        { memberId: member.id, amountCents: 5900 },
        { memberId: member.id, amountCents: 5900, paidAt: now, status: "paid" },
      );
  } else {
    const client = enabled("clients")
      ? await ensure(
          "Client",
          { email: "sam.rivera@example.test" },
          {
            name: "Sam Rivera",
            email: "sam.rivera@example.test",
            phone: "+1 555 010 2020",
            notes: "Prefers a morning appointment",
          },
        )
      : undefined;
    const service = enabled("services")
      ? await ensure(
          "Service",
          { name: "Cut & finish" },
          { name: "Cut & finish", priceCents: 6800, durationMinutes: 60 },
        )
      : undefined;
    const stylist = enabled("staff")
      ? await ensure(
          "Staff",
          { email: "morgan.chen@example.test" },
          {
            name: "Morgan Chen",
            email: "morgan.chen@example.test",
            specialty: "Cut and color",
            active: true,
          },
        )
      : undefined;
    const appointment =
      client && service && stylist && enabled("appointments")
        ? await ensure(
            "Appointment",
            {
              clientId: client.id,
              serviceId: service.id,
              staffId: stylist.id,
              status: "scheduled",
            },
            {
              clientId: client.id,
              serviceId: service.id,
              staffId: stylist.id,
              startsAt: new Date(now.getTime() + 2 * 60 * 60_000),
              status: "scheduled",
            },
          )
        : undefined;
    if (appointment && enabled("payments"))
      await ensure(
        "Payment",
        { appointmentId: appointment.id },
        {
          appointmentId: appointment.id,
          amountCents: 6800,
          paidAt: now,
          status: "paid",
        },
      );
    if (enabled("inventory"))
      await ensure(
        "InventoryItem",
        { name: "Color-safe shampoo" },
        { name: "Color-safe shampoo", quantity: 8, reorderLevel: 4 },
      );
  }
  console.log(
    `Seeded administrator ${email} and sample ${project.industry} records.`,
  );
}

async function hashPassword(value: string): Promise<string> {
  const { hash } = await import("bcryptjs");
  return hash(value, 12);
}

main().finally(async () => prisma.$disconnect());

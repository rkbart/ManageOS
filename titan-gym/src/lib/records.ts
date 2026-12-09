import { z } from "zod";
import { industry } from "@/generated/industry";
import { project } from "@/generated/project";
import { modelDelegate, type ModelRow } from "@/lib/model";
import { moduleEnabled } from "@/lib/modules";
import type { IndustryResource } from "@/lib/industry-types";

type Resource = IndustryResource;
export type RecordRow = ModelRow;

export function getResource(moduleId: string): Resource {
  if (!moduleEnabled(moduleId))
    throw new Error("This module is not enabled in this application.");
  const resource = industry.resources.find(
    (entry) => entry.module === moduleId,
  );
  if (!resource)
    throw new Error("This module does not have a record workspace.");
  return resource;
}

export async function listRecords(moduleId: string): Promise<RecordRow[]> {
  const resource = getResource(moduleId);
  const { beforeList } = await import("@/lib/industry-workflows");
  await beforeList(moduleId);
  return modelDelegate(resource.model).findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function getRecord(
  moduleId: string,
  id: string,
): Promise<RecordRow | null> {
  return modelDelegate(getResource(moduleId).model).findUnique({
    where: { id },
  });
}

function fieldSchema(field: Resource["fields"][number]) {
  let value: z.ZodType = z
    .string()
    .trim()
    .min(1, { error: `${field.label} cannot be blank.` });
  switch (field.type) {
    case "email":
      value = z
        .string()
        .trim()
        .pipe(z.email({ error: `${field.label} must be a valid email.` }))
        .transform((entry) => entry.toLowerCase());
      break;
    case "number":
      value = field.name.endsWith("Cents")
        ? z.coerce
            .number()
            .finite()
            .nonnegative({ error: `${field.label} must be zero or greater.` })
        : z.coerce
            .number()
            .int()
            .nonnegative({
              error: `${field.label} must be a whole number greater than or equal to zero.`,
            });
      break;
    case "date":
      value = z
        .string()
        .refine(
          (entry) => !Number.isNaN(new Date(`${entry}T00:00:00`).getTime()),
          { error: `${field.label} must be a valid date.` },
        )
        .transform((entry) => new Date(`${entry}T00:00:00`));
      break;
    case "datetime-local":
      value = z
        .string()
        .refine((entry) => !Number.isNaN(new Date(entry).getTime()), {
          error: `${field.label} must be a valid date and time.`,
        })
        .transform((entry) => new Date(entry));
      break;
    case "select":
      value = z
        .string()
        .refine(
          (entry) => Boolean(field.relation) || field.options?.includes(entry),
          { error: `${field.label} has an invalid value.` },
        );
      break;
  }
  if (!field.required) value = value.optional();
  return value;
}

export function parseRecordInput(
  resource: Resource,
  formData: FormData,
): RecordRow {
  const shape = Object.fromEntries(
    resource.fields.map((field) => [field.name, fieldSchema(field)]),
  );
  const input = Object.fromEntries(
    resource.fields.map((field) => {
      const value = formData.get(field.name);
      if (
        value === null ||
        (typeof value === "string" && value.trim() === "")
      ) {
        if (field.required) throw new Error(`${field.label} is required.`);
        return [field.name, undefined];
      }
      if (typeof value !== "string")
        throw new Error(`${field.label} must be text.`);
      return [field.name, value];
    }),
  );
  const result = z.object(shape).safeParse(input);
  if (!result.success)
    throw new Error(
      result.error.issues[0]?.message ?? "Check the form fields.",
    );
  const output: RecordRow = {};
  for (const field of resource.fields) {
    let value: unknown = result.data[field.name];
    if (value !== undefined && field.name.endsWith("Cents")) {
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(Math.round(value * 100))
      )
        throw new Error(`${field.label} is outside the supported range.`);
      value = Math.round(value * 100);
    }
    if (value !== undefined)
      output[field.name] = field.name === "active" ? value === "true" : value;
  }
  return output;
}

export async function saveRecord(
  moduleId: string,
  formData: FormData,
): Promise<void> {
  const resource = getResource(moduleId);
  const data = parseRecordInput(resource, formData);
  for (const field of resource.fields)
    if (field.relation && typeof data[field.name] === "string") {
      const related = await listRecords(field.relation);
      if (!related.some((record) => record.id === data[field.name]))
        throw new Error(`Select a valid ${field.label.toLowerCase()}.`);
    }
  const id = formData.get("recordId");
  const { beforeSave } = await import("@/lib/industry-workflows");
  await beforeSave(resource, data, typeof id === "string" ? id : undefined);
  if (typeof id === "string" && id)
    await modelDelegate(resource.model).update({ where: { id }, data });
  else await modelDelegate(resource.model).create({ data });
}

export async function removeRecord(
  moduleId: string,
  id: string,
): Promise<void> {
  await modelDelegate(getResource(moduleId).model).delete({ where: { id } });
}

export function displayValue(value: unknown, fieldName: string): string {
  if (value === null || value === undefined || value === "") return "—";
  if (value instanceof Date)
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      ...(fieldName.endsWith("At") ? { timeStyle: "short" as const } : {}),
    }).format(value);
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  if (fieldName.endsWith("Cents") && typeof value === "number")
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: project.currency,
    }).format(value / 100);
  return String(value);
}

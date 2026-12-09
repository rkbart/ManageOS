import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

export function toSafeInteger(
  value: FormDataEntryValue | null,
  label: string,
): number {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0)
    throw new Error(
      `${label} must be a whole number greater than or equal to zero.`,
    );
  return number;
}

export function toDate(value: FormDataEntryValue | null, label: string): Date {
  if (typeof value !== "string" || !value)
    throw new Error(`${label} is required.`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime()))
    throw new Error(`${label} must be a valid date.`);
  return date;
}

import { describe, expect, it } from "vitest";
import { credentialsSchema, toDate, toSafeInteger } from "@/lib/validation";
import { getResource, parseRecordInput } from "@/lib/records";

describe("input validation", () => {
  it("accepts valid credentials and rejects malformed email and short passwords", () => {
    expect(
      credentialsSchema.safeParse({
        email: "owner@example.com",
        password: "long-enough-password",
      }).success,
    ).toBe(true);
    expect(
      credentialsSchema.safeParse({ email: "bad-email", password: "short" })
        .success,
    ).toBe(false);
  });

  it("accepts non-negative whole numbers and valid dates", () => {
    expect(toSafeInteger("12", "Capacity")).toBe(12);
    expect(toDate("2026-12-09", "Date")).toBeInstanceOf(Date);
    expect(() => toSafeInteger("-1", "Capacity")).toThrow(/whole number/);
    expect(() => toDate("not-a-date", "Date")).toThrow(/valid date/);
  });

  it("validates and converts Gym member records using the preset resource", () => {
    const data = new FormData();
    data.set("name", " Jordan Lee ");
    data.set("email", "JORDAN@example.test");
    data.set("status", "active");
    const resource = getResource("members");
    expect(parseRecordInput(resource, data)).toEqual({
      name: "Jordan Lee",
      email: "jordan@example.test",
      status: "active",
    });
  });

  it("converts entered currency values to integer minor units", () => {
    const data = new FormData();
    data.set("name", "Monthly");
    data.set("priceCents", "49.95");
    data.set("durationDays", "30");
    expect(parseRecordInput(getResource("plans"), data)).toEqual({
      name: "Monthly",
      priceCents: 4995,
      durationDays: 30,
    });
  });
});

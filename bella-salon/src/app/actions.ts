"use server";

import { hash, compare } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearSession,
  createSession,
  requireAdmin,
  requireUser,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getResource, removeRecord, saveRecord } from "@/lib/records";
import { credentialsSchema } from "@/lib/validation";

export async function loginAction(formData: FormData): Promise<void> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/login?error=credentials");
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (!user || !(await compare(parsed.data.password, user.passwordHash)))
    redirect("/login?error=credentials");
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}

export async function saveRecordAction(formData: FormData): Promise<void> {
  await requireUser();
  const moduleId = String(formData.get("moduleId") ?? "");
  try {
    getResource(moduleId);
    await saveRecord(moduleId, formData);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to save this record.";
    redirect(
      `/${encodeURIComponent(moduleId)}?error=${encodeURIComponent(message)}`,
    );
  }
  revalidatePath(`/${moduleId}`);
  revalidatePath("/dashboard");
  redirect(`/${moduleId}?saved=1`);
}

export async function deleteRecordAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const moduleId = String(formData.get("moduleId") ?? "");
  const recordId = String(formData.get("recordId") ?? "");
  try {
    await removeRecord(moduleId, recordId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to delete this record.";
    redirect(
      `/${encodeURIComponent(moduleId)}?error=${encodeURIComponent(message)}`,
    );
  }
  revalidatePath(`/${moduleId}`);
  revalidatePath("/dashboard");
  redirect(`/${moduleId}?deleted=1`);
}

export async function createStaffUserAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "STAFF");
  if (
    name.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 12 ||
    !["STAFF", "ADMIN"].includes(role)
  ) {
    redirect("/settings/users?error=validation");
  }
  try {
    await prisma.user.create({
      data: { name, email, passwordHash: await hash(password, 12), role },
    });
  } catch {
    redirect("/settings/users?error=exists");
  }
  revalidatePath("/settings/users");
  redirect("/settings/users?saved=1");
}

export async function deleteUserAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin();
  const id = String(formData.get("userId") ?? "");
  if (!id || id === actor.id) redirect("/settings/users?error=self");
  const target = await prisma.user.findUnique({
    where: { id },
    select: { role: true },
  });
  if (
    target?.role === "ADMIN" &&
    (await prisma.user.count({ where: { role: "ADMIN" } })) <= 1
  )
    redirect("/settings/users?error=last-admin");
  await prisma.user.delete({ where: { id } });
  revalidatePath("/settings/users");
  redirect("/settings/users?deleted=1");
}

export async function setUserRoleAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin();
  const id = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!id || id === actor.id || !["ADMIN", "STAFF"].includes(role))
    redirect("/settings/users?error=self");
  const target = await prisma.user.findUnique({
    where: { id },
    select: { role: true },
  });
  if (
    target?.role === "ADMIN" &&
    role !== "ADMIN" &&
    (await prisma.user.count({ where: { role: "ADMIN" } })) <= 1
  )
    redirect("/settings/users?error=last-admin");
  await prisma.user.update({ where: { id }, data: { role } });
  revalidatePath("/settings/users");
  redirect("/settings/users?saved=1");
}

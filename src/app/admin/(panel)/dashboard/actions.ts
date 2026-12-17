"use server";

import { getDashboard, getYearAccuracy } from "@/lib/admin/api";
import { periodSchema } from "@/lib/admin/growth-schema";
import { requireAdmin } from "@/lib/admin/session";

export async function loadDashboard(period: unknown, comparison?: unknown) {
  await requireAdmin();
  const range = periodSchema.parse(period);
  return getDashboard(range, periodSchema.nullish().parse(comparison) ?? undefined);
}

export async function loadYearAccuracy() {
  await requireAdmin();
  return getYearAccuracy();
}

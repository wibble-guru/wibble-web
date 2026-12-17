"use server";

import { getDashboard } from "@/lib/admin/api";
import { periodSchema } from "@/lib/admin/growth-schema";
import { requireAdmin } from "@/lib/admin/session";

export async function loadDashboard(period: unknown, comparison?: unknown) {
  await requireAdmin();
  const range = periodSchema.parse(period);
  return getDashboard(range, periodSchema.nullish().parse(comparison) ?? undefined);
}

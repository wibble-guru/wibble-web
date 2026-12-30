"use server";
import { requireAdmin } from "@/lib/admin/session";
import { addCampaign, saveNote, getFunnel, getInterval } from "@/lib/admin/api";
import { periodSchema } from "@/lib/admin/growth-schema";
import { z } from "zod";
export async function save(input: unknown, campaign: boolean) {
  await requireAdmin();
  return campaign ? addCampaign(input) : saveNote(input);
}
export async function traffic(from: string, to: string) {
  await requireAdmin();
  periodSchema.parse({ from, to });
  return getFunnel(from, to);
}
export async function compare(at: string, hours: number, offset: number) {
  await requireAdmin();
  const start = Date.parse(z.iso.datetime().parse(at));
  if (![1, 3, 6, 12, 24, 72].includes(hours) || ![0, 1, 7, 28].includes(offset))
    throw Error();
  const duration = Math.min(Date.now() - start - 3000, hours * 3600000);
  if (duration <= 0) throw Error();
  const range = (t: number) =>
    getInterval(
      new Date(t).toISOString(),
      new Date(t + duration).toISOString(),
    );
  const after = await range(start);
  const before = [];
  for (const gap of offset === 28 ? [7, 14, 21, 28] : [offset]) {
    before.push(await range(start - (gap ? gap * 86400000 : duration)));
  }
  return { before, after, duration };
}

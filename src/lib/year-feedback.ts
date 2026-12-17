import { z } from "zod";

export const yearResponse = z.strictObject({
  actual: z.int().min(1900).max(new Date().getFullYear()),
  predicted: z.int().min(1983).max(2018).nullable(),
  answers: z.array(z.strictObject({
    id: z.string().regex(/^(?:[MD](?:0[1-9]|10)|P0[1-9]|[TS]0[1-7]|V0[1-8]|W0[1-6]|Q0[1-3])$/),
    option: z.int().min(1).max(5),
  })).min(12).max(45),
}).refine(({ answers }) => new Set(answers.map(a => a.id)).size === answers.length);

export const feedbackBody = z.strictObject({ play: z.uuidv4(), response: yearResponse });

export async function sendYearResponse(play: string, data: unknown, disabled: () => boolean) {
  if (disabled()) return "disabled";
  const parsed = feedbackBody.safeParse({ play, response: data });
  if (!parsed.success) return "failed";
  for (const delay of [0, 500, 1500]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    if (disabled()) return "disabled";
    try {
      const result = await fetch("/api/year-guess", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data), signal: AbortSignal.timeout(5000),
      });
      if (result.status === 204) return "saved";
      if (result.status === 429) return "duplicate";
      if (result.status !== 409) break;
    } catch { break; }
  }
  return "failed";
}

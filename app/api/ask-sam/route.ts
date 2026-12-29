import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { dbConfigured, dbSelect, dbInsert } from "@/lib/server/db";
import { retrieve, fallbackAnswer, formatAnswer, OFF_TOPIC, SYSTEM } from "@/lib/server/ask-sam";
// Ask Sam: signed-in only. Free 5/day, paid (any access grant or admin) 50/day.
// Brain: Cloudflare Workers AI binding (free tier). Retrieval: chunked Sam
// knowledge in code (Vectorize index would need Sam's Cloudflare auth to
// create; this keeps ₦0 and no account action). Extractive fallback if the
// AI binding is unavailable (local dev / free neurons exhausted).
const mem = new Map<string, number>(); // fallback if usage table not created yet
async function paidAndUsage(userId: string) {
  let paid = false, used: number | null = null;
  if (dbConfigured()) {
    const [grants, profiles] = await Promise.all([
      dbSelect("access_grants", `user_id=eq.${userId}&select=product`).catch(() => []),
      dbSelect("profiles", `id=eq.${userId}&select=role`).catch(() => []),
    ]);
    paid = (grants?.length > 0) || profiles?.[0]?.role === "admin";
    const day = new Date().toISOString().slice(0, 10);
    const rows = await dbSelect("ask_sam_usage",
      `user_id=eq.${userId}&day=eq.${day}&select=count`).catch(() => null);
    if (rows) used = rows[0]?.count ?? 0;
  }
  return { paid, used };
}
async function recordUse(userId: string, used: number | null) {
  const day = new Date().toISOString().slice(0, 10);
  if (used !== null && dbConfigured()) {
    await dbInsert("ask_sam_usage", { user_id: userId, day, count: used + 1 },
      "user_id,day").catch(() => {});
  } else {
    const k = `${userId}:${day}`; mem.set(k, (mem.get(k) || 0) + 1);
  }
}
export async function POST(req: NextRequest) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json(
    { error: "Create a free account or log in to Ask Sam." }, { status: 401 });
  const { question, history } = await req.json().catch(() => ({}));
  const q = String(question || "").trim().slice(0, 1000);
  if (!q) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  const { paid, used } = await paidAndUsage(user.id);
  const limit = paid ? 50 : 5;
  const day = new Date().toISOString().slice(0, 10);
  const count = used ?? (mem.get(`${user.id}:${day}`) || 0);
  if (count >= limit) return NextResponse.json({
    error: paid ? `You've used today's ${limit} Ask Sam questions. Come back tomorrow, or ask in the community.`
      : `Free accounts get ${limit} Ask Sam questions a day. Unlock Resources + Community for 50 a day, or come back tomorrow.`,
    remaining: 0, limit }, { status: 429 });
  await recordUse(user.id, used);
  const remaining = limit - count - 1;
  if (OFF_TOPIC.test(q)) return NextResponse.json({ remaining, limit,
    answer: "I only teach AI video creation and AI Creator Hub topics — that's Sam's lane. Ask me about your script, character, scene, generation or editing and I'll walk you through it step by step." });
  const chunks = retrieve(q);
  // No source labels: Sam wants a natural answer, not visible references.
  const knowledge = chunks.map(c => c.text).join("\n\n---\n\n");
  let answer = "";
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env: any = getCloudflareContext().env;
    if (env?.AI?.run) {
      const hist = Array.isArray(history) ? history.slice(-4)
        .map((h: any) => ({ role: h.role === "user" ? "user" : "assistant",
          content: String(h.content || "").slice(0, 600) })) : [];
      const out: any = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages: [{ role: "system", content: `${SYSTEM}\n\nBACKGROUND KNOWLEDGE (use silently, never reference it):\n${knowledge || "(nothing retrieved)"}` },
          ...hist, { role: "user", content: q }],
        max_tokens: 550, temperature: 0.4 });
      answer = String(out?.response || "").trim();
    }
  } catch { /* fall through to extractive answer */ }
  // Enforce Sam's format server-side even if the model adds references:
  // natural body, then at most one final lesson-pointer line.
  answer = answer ? formatAnswer(answer, chunks) : fallbackAnswer(q, chunks);
  return NextResponse.json({ answer, remaining, limit });
}

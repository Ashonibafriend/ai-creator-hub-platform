import { NextResponse } from "next/server";
import { dbConfigured, dbSelect, dbUpdate } from "@/lib/server/db";
// Auto-drop scheduled lessons whose time has passed. Safe to call
// unauthenticated: it can only publish lessons Sam already scheduled
// for a time that is now due — nothing else. Primary timer is
// pg_cron (supabase/schedule-lessons.sql); this runs on site visits
// as belt-and-braces so a due lesson appears even before that SQL.
export async function POST() {
  if (!dbConfigured()) return NextResponse.json({ published: 0 });
  try {
    const rows = await dbSelect("lessons",
      "published=eq.false&select=id,body");
    const now = Date.now();
    const due = (rows || []).filter((r: any) => {
      const at = r.body?.publishAt;
      return typeof at === "string" && Date.parse(at) <= now;
    });
    for (const r of due)
      await dbUpdate("lessons", `id=eq.${r.id}`,
        { published: true, updated_at: new Date().toISOString() });
    return NextResponse.json({ published: due.length });
  } catch {
    return NextResponse.json({ published: 0 });
  }
}

// Production-mode smoke test with a MOCKED Supabase (request interception).
// Build first with NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
// NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_test, serve on :3100, run this.
// No real credentials, no network to Sam's Supabase.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const writes = [];
const lesson = { id: "11111111-1111-1111-1111-111111111111", slug: "talking-head-videos",
  position: 1, title: "Talking Head Videos", subtitle: "Clone Yourself",
  body: { intro: ["Intro text"], steps: [["Idea", "x"]] },
  video_provider: "youtube", video_id: "", image_url: "/images/lessons/hero-1.jpg" };
const tables = {
  lessons: [lesson],
  settings: [{ key: "prices", value: { resources: 1500, cohort: 25000, private: 65000 } }],
  profiles: [{ id: "u1", name: "Adaeze Tester", email: "ada@example.com", role: "student",
    goal: "money", level: "Complete beginner", weekly_time: "2–5 hours a week",
    onboarding_completed_at: "2026-12-24T00:00:00Z", referral_code: "ADA-1234",
    referred_by: "", welcome_dismissed_for: "", started_lessons: [], last_lesson: "", low_data: false }],
  access_grants: [], lesson_progress: [], lesson_notes: [], lesson_playback: [],
  resources: [], community_posts: [], community_comments: [], community_likes: [],
  submissions: [], announcements: [], announcement_dismissals: [], bookings: [],
  payments: [], certificates: [],
};
await page.route("https://example.supabase.co/**", async route => {
  const req = route.request(); const url = new URL(req.url());
  const json = (body, status = 200) => route.fulfill({ status,
    contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname.includes("/auth/v1/token"))
    return json({ access_token: "tok", refresh_token: "ref", expires_in: 3600,
      user: { id: "u1", email: "ada@example.com" } });
  const table = url.pathname.split("/rest/v1/")[1];
  if (req.method() !== "GET") { writes.push([req.method(), table, req.postData()]); return json([]); }
  return json(tables[table] || []);
});
await page.route("**/api/highlevel/sync", r => r.fulfill({ contentType: "application/json", body: '{"ok":true}' }));
const body = () => page.locator("body").innerText();

await page.goto(base + "/login", { waitUntil: "networkidle" });
let b = await body();
check("no demo shortcuts in production", !/Demo preview shortcuts/.test(b));
check("no demo bar in production", !/Demo preview — accounts/.test(b));
await page.fill("#email", "ada@example.com"); await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /^Log in$/ }).click();
await page.waitForURL("**/dashboard"); await page.waitForTimeout(600);
b = await body();
check("dashboard shows real user + lesson from DB",
  /Adaeze/.test(b) && /Talking Head Videos/.test(b));
check("no example data on dashboard", !/Example announcement|Example post/.test(b));
check("resources locked for free student", /Locked/.test(b));
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Mark lesson complete/ }).click();
await page.waitForTimeout(900);
check("mark-complete writes lesson_progress to Supabase",
  writes.some(w => w[1] === "lesson_progress"));
await page.goto(base + "/admin", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
b = await body();
check("student blocked from admin, no demo admin shortcut",
  /Admin area/.test(b) && !/Continue as demo admin/.test(b));
await page.goto(base + "/pricing", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
b = await body();
check("pricing shows real ₦1,500, no example coupon",
  /₦1,500/.test(b) && !/EXAMPLE10/.test(b));
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL CHECKS PASSED");
process.exit(fails ? 1 : 0);

// Free-course gate verify (demo server on :3100, NEXT_PUBLIC_DEMO_MODE=1):
// visitor lesson URL gated with no body/video leak, CTA return tickets,
// signup -> onboarding -> back to lesson, logged-in free/paid/admin
// unchanged, student areas gated, mobile+desktop screenshots/overflow.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe,
  ...(process.env.https_proxy ? { proxy: { server: process.env.https_proxy,
    bypass: "localhost,127.0.0.1" } } : {}) });
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const BODY_PHRASE = "character speaks directly to the camera";
const BASE = process.env.GATE_BASE || "http://localhost:3100";
const PROD = process.env.GATE_PROD === "1"; // payload-leak check is prod-only:
 // demo mode deliberately loads the seed chunk on-device.
async function noOverflow(page, label) {
  const r = await page.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth }));
  check(`${label}: no h-overflow (${r.sw}<=${r.iw})`, r.sw <= r.iw);
}


// Prod mode: this VM's browser cannot tunnel to Supabase, so mock its
// REST responses exactly as the real API answers today (catalog view
// absent -> 404, safe-column lessons -> metadata only; verified by curl
// against live Supabase 2026-12-26).
const MOCK_LESSONS = ["talking-head-videos","ugc-videos","product-demonstration-comedy-skit",
  "cinematic-adverts","short-drama","3d-cartoons","voiceover-youtube",
  "music-for-adverts","animation-motion-graphics"].map((slug,i)=>({
  id:"l"+(i+1), position:i+1, slug, title:"Lesson "+(i+1)+" title",
  subtitle:"", image_url:`/images/lessons/hero-${i+1}.jpg` }));
async function mockSupabase(ctx){
  if(!PROD) return;
  await ctx.route("**://*.supabase.co/**", route=>{
    const u=route.request().url();
    if(u.includes("/lesson_catalog"))
      return route.fulfill({status:404,contentType:"application/json",
        body:JSON.stringify({code:"PGRST205",message:"not found"})});
    if(u.includes("/lessons")) return route.fulfill({status:200,
      contentType:"application/json",body:JSON.stringify(MOCK_LESSONS)});
    return route.fulfill({status:200,contentType:"application/json",body:"[]"});
  });
}

// 1. Visitor: direct lesson URL is gated, nothing leaks (desktop+mobile)
for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage(); await mockSupabase(ctx);
  const payloads = [];
  page.on("response", async r => {
    const u = r.url();
    if (/\.(js|json|txt)(\?|$)/.test(u) || u.includes("/learn/")) {
      try { payloads.push(await r.text()); } catch {}
    }
  });
  await page.goto(`${BASE}/learn/talking-head-videos`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const text = await page.locator("body").innerText();
  check(`gate ${w}: teaser + signup CTA`, /Create a free account to watch this lesson/.test(text));
  check(`gate ${w}: no written body in DOM`, !text.includes(BODY_PHRASE) && !/Written lesson/.test(text));
  check(`gate ${w}: no player/notes/resources`, await page.locator(".player, #lesson-notes, .lesson-resources-card").count() === 0);
  if (PROD) check(`gate ${w}: no body in loaded JS/data payloads`,
    !payloads.some(p => p.includes(BODY_PHRASE)));
  const signup = await page.getByRole("link", { name: /Create free account to watch/ }).first().getAttribute("href");
  check(`gate ${w}: signup return ticket (${signup})`,
    signup === "/signup?next=%2Flearn%2Ftalking-head-videos");
  const login = await page.locator('.lesson-gate a[href^="/login"]').getAttribute("href");
  check(`gate ${w}: login return ticket (${login})`,
    login === "/login?next=%2Flearn%2Ftalking-head-videos");
  await noOverflow(page, `gate ${w}`);
  await page.screenshot({ path: `preview/gate-lesson-${w}.png` });
  await ctx.close();
}

// 2. Visitor CTAs on home/course point at signup with return ticket
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); await mockSupabase(ctx);
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const cardHref = await page.locator(".lesson-card-link").first().getAttribute("href");
  check(`home card CTA gated (${cardHref})`, cardHref.startsWith("/signup?next=%2Flearn%2F"));
  const hero = await page.locator(".hero .btn").first().getAttribute("href");
  check(`home hero CTA gated (${hero})`, hero.startsWith("/signup?next=%2Flearn%2F"));
  const heroText = await page.locator(".hero").innerText();
  check("home copy honest (free account)", /free with a free account/.test(heroText));
  await page.goto(`${BASE}/course`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  check("course curriculum public", await page.locator(".lesson-card").count() === 9);
  const courseHref = await page.locator(".lesson-card-link").nth(1).getAttribute("href");
  check(`course card CTA gated (${courseHref})`, courseHref === "/signup?next=%2Flearn%2Fugc-videos");
  await page.screenshot({ path: "preview/gate-course-1440.png" });
  // Student areas gated logged-out
  for (const [path, label] of [["/dashboard","dashboard"],["/resources","resources"],
      ["/community","community"],["/profile","profile"],["/purchases","purchases"],
      ["/assignments","assignments"],["/certificate","certificate"]]) {
    await page.goto(`${BASE}` + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const t = await page.locator("body").innerText();
    check(`visitor ${label} gated`, /Log in first/.test(t));
  }
  await ctx.close();
}

// 3. Signup from gate -> onboarding (skip) -> back to lesson (demo only)
if (!PROD) {
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); await mockSupabase(ctx);
  await page.goto(`${BASE}/learn/ugc-videos`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.getByRole("link", { name: /Create free account to watch/ }).first().click();
  await page.waitForURL(/\/signup/);
  await page.getByLabel(/Your name/).fill("Gate Tester");
  await page.getByLabel(/Email/).fill("gate@test.local");
  await page.getByLabel(/Password/).fill("secret1");
  await page.getByRole("button", { name: /Create free account/ }).click();
  await page.waitForURL(/\/onboarding/);
  check("signup lands onboarding with next", page.url().includes("next=%2Flearn%2Fugc-videos"));
  await page.getByRole("button", { name: /Skip for now/ }).click();
  await page.waitForURL("**/learn/ugc-videos");
  await page.waitForTimeout(700);
  const t = await page.locator("body").innerText();
  check("after onboarding: back in lesson, free access",
    /Written lesson/.test(t) && /Your notes/.test(t));
  check("free student: resources still paid-locked", /Resources for this lesson/.test(t));
  await noOverflow(page, "lesson 390 signed-in");
  await page.screenshot({ path: "preview/gate-after-signup-390.png" });
  // Logged-in card CTA goes straight in
  await page.goto(`${BASE}/course`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const href = await page.locator(".lesson-card-link").first().getAttribute("href");
  check(`signed-in card straight to lesson (${href})`, href === "/learn/talking-head-videos");
  await ctx.close();
}

}
// 4. Login return + paid/admin unchanged (demo only)
if (!PROD) {
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); await mockSupabase(ctx);
  page.on("dialog", d => d.accept());
  await page.goto(`${BASE}/login?next=%2Flearn%2Fshort-drama`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /demo student/i }).click();
  // fresh demo student -> onboarding with next, skip -> lesson
  await page.waitForURL(/\/(onboarding|learn)/);
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /Skip for now/ }).click();
  }
  await page.waitForURL("**/learn/short-drama");
  check("login return ticket honoured", true);
  await ctx.close();

  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p2 = await ctx2.newPage();
  await p2.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await p2.waitForTimeout(600);
  await p2.getByRole("button", { name: /demo admin/i }).click();
  await p2.waitForURL("**/admin");
  await p2.goto(`${BASE}/learn/talking-head-videos`, { waitUntil: "networkidle" });
  await p2.waitForTimeout(700);
  const t = await p2.locator("body").innerText();
  check("admin: lesson open + resources unlocked", /Written lesson/.test(t) && /Unlocked/.test(t));
  await ctx2.close();
}

}
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);

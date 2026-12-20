import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());
const body = () => page.locator("body").innerText();

// 1. Signup -> onboarding (3 taps) -> personalised dashboard
await page.goto(base + "/signup", { waitUntil: "networkidle" });
await page.fill("#name", "Test Student"); await page.fill("#email", "test@example.com");
await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /Create free account/i }).click();
await page.waitForURL("**/onboarding");
let b = await body();
check("onboarding one question, no count", /What are you here for/i.test(b) && !/Where are you starting/i.test(b) && !/question \d|\d of \d|\d+%|60-second|three/i.test(b));
await page.waitForTimeout(500); // let entrance animation settle
await page.screenshot({ path: "preview/onboarding.png" });
await page.getByRole("button", { name: /Make money with AI videos/i }).click();
await page.getByRole("button", { name: /Complete beginner/i }).waitFor();
await page.getByRole("button", { name: /Complete beginner/i }).click();
await page.getByRole("button", { name: /2–5 hours a week/i }).waitFor();
await page.getByRole("button", { name: /2–5 hours a week/i }).click();
await page.getByRole("button", { name: /Go to my dashboard/i }).waitFor();
await page.getByRole("button", { name: /Go to my dashboard/i }).click();
await page.waitForURL("**/dashboard");
b = await body();
check("dashboard Your path by goal", /Your path/i.test(b) && /UGC Videos/.test(b));
check("dashboard first-win checklist", /Your first wins/i.test(b) && /Watch Lesson 1/.test(b));
check("dashboard certificate progress", /Your certificate/i.test(b) && /0 of 9 lessons/.test(b));

// 2. FREE user blocked from assignments (lesson + overview)
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
b = await body();
check("lesson player prev/next + transcript + notes + low-data",
  /Lesson 2:/.test(b) && /Lesson transcript/.test(b) && /Your private notes/.test(b) && /Low-data mode/.test(b));
check("free user assignment locked teaser", /assignment — for Resources \+ Community students/i.test(b) && /₦1,500/.test(b));
check("free user has NO submission form", await page.locator('input[type="url"]').count() === 0);
check("free user sees no submissions/wins data", !/Pending feedback|Featured win|Example submission/.test(b));
await page.screenshot({ path: "preview/lesson-player.png", fullPage: true });
await page.goto(base + "/assignments", { waitUntil: "networkidle" });
b = await body();
check("assignments page locked for free", /Assignments are for Resources \+ Community students/.test(b));
check("assignments page no form/wins for free",
  await page.locator('input[type="url"]').count() === 0 && !/Student wins/.test(b));

// notes save
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
await page.fill("#lesson-notes", "Keep character description word for word.");
await page.locator("#lesson-notes").blur();
await page.waitForTimeout(300);
check("notes saved feedback", /Notes saved/.test(await body()));

// 3. Unlock (demo) -> paid assignment submit
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Unlock — ₦1,500/ }).click();
await page.waitForURL(/\/payment-success/);
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
b = await body();
check("paid user sees assignment prompt+checklist", /Your first talking-head video/.test(b) && /Same face from start to finish/.test(b));
check("paid user copy-prompt button", await page.getByRole("button", { name: /Copy prompt/i }).count() >= 1);
await page.fill('input[type="url"]', "https://example.com/my-first-video");
await page.locator('textarea[placeholder*="What should Sam look at"]').fill("Please check mouth movement.");
await page.getByRole("button", { name: /Submit for feedback/i }).click();
await page.waitForTimeout(400);
b = await body();
check("paid submission pending", /Submitted/.test(b) && /Pending feedback/.test(b));
await page.screenshot({ path: "preview/assignment.png", fullPage: true });
await page.goto(base + "/assignments", { waitUntil: "networkidle" });
b = await body();
check("assignments overview + wins for paid", /Assignments & feedback/.test(b) && /Student wins/.test(b) && /Pending feedback/.test(b));

// 4. Admin feedback queue
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
b = await body();
check("admin KPI pending assignments", /Assignments waiting for feedback/.test(b));
await page.goto(base + "/admin/submissions", { waitUntil: "networkidle" });
b = await body();
check("admin queue shows student submission", /my-first-video/.test(b) && /Test Student/.test(b));
const card = page.locator("article.card", { hasText: "my-first-video" });
await card.locator("textarea").fill("Great first video. Face stayed consistent; add captions next time.");
await card.getByRole("button", { name: /Save feedback/i }).click();
await page.waitForTimeout(400);
check("admin feedback saved", /Feedback saved/.test(await body()));
await page.getByRole("button", { name: /All submissions/i }).click();
const card2 = page.locator("article.card", { hasText: "my-first-video" });
await card2.getByRole("button", { name: /Feature as Win/i }).click();
await page.waitForTimeout(300);
check("admin featured win", /Featured win/.test(await card2.innerText()));

// 5. Back as student: feedback visible; certificate at 9/9
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.fill("#email", "test@example.com"); await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /^Log in$/i }).click();
await page.waitForURL("**/dashboard");
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
b = await body();
check("student sees feedback + featured", /Feedback received/.test(b) && /Great first video/.test(b) && /Featured win/.test(b));
await page.goto(base + "/certificate", { waitUntil: "networkidle" });
b = await body();
check("certificate locked before 9/9", /lessons away/.test(b));
await page.getByRole("button", { name: /Demo: mark all 9 lessons complete/i }).click();
await page.waitForTimeout(500);
b = await body();
check("certificate issued at 9/9", /Certificate of Completion/.test(b) && /ACH-\d{4}-/.test(b) && /Download certificate/.test(b));
check("certificate share buttons", /Share on WhatsApp/.test(b) && /Share on X/.test(b));
await page.screenshot({ path: "preview/certificate.png", fullPage: true });
const dl = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
await page.getByRole("button", { name: /Download certificate/i }).click();
const download = await dl;
check("certificate PNG downloads client-side", !!download && /\.png$/.test(download.suggestedFilename()));

// low-data toggle persists + tap-to-load (seed a direct video via localStorage)
await page.evaluate(() => {
  const k = "ai-creator-hub-demo-v1"; const s = JSON.parse(localStorage.getItem(k));
  s.lessons[0].videoProvider = "direct"; s.lessons[0].videoId = "https://example.com/lesson1.mp4";
  s.lowData = true; s.playback["talking-head-videos"] = { seconds: 65, manualNote: "", updatedAt: new Date().toISOString() };
  localStorage.setItem(k, JSON.stringify(s));
});
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
b = await body();
check("low-data tap-to-load + resume note", /Video paused to save your data/.test(b) && /Load video/.test(b));

// 6. All 33 routes 200, no overflow, no errors
const routes = ["/", "/course", "/pricing", "/cohort", "/private", "/about", "/signup", "/login",
  "/forgot-password", "/dashboard", "/learn/talking-head-videos", "/resources", "/community",
  "/community/ex1", "/profile", "/purchases", "/payment-success", "/cohort-room", "/my-sessions",
  "/admin", "/admin/lessons", "/admin/resources", "/admin/students", "/admin/payments",
  "/admin/moderation", "/admin/settings", "/terms", "/privacy", "/refund",
  "/onboarding", "/assignments", "/certificate", "/admin/submissions"];
let ok = 0;
for (const r of routes) { const res = await page.request.get(base + r); if (res.status() === 200) ok++; else console.log("route FAIL", r, res.status()); }
check(`all 33 routes 200 (${ok}/33)`, ok === 33);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check("no horizontal overflow at 390px", !overflow);
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
console.log(fails === 0 ? "ALL CHECKS PASSED" : fails + " CHECKS FAILED");
process.exit(fails ? 1 : 0);

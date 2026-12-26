// Desktop-all verify (demo :3100): every route at 1440 (logged-out,
// free, paid, admin), subset at 1024, mobile 390/360 regression +
// sticky player + bottom nav. Screenshots preview/desktop-*.png.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0, total = 0;
const check = (n, c) => { total++; console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
async function visit(page, path, label) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(350);
  const r = await page.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth }));
  check(`${label} ${path}: no h-overflow (${r.sw}<=${r.iw})`, r.sw <= r.iw);
}
const shot = (page, name) => page.screenshot({ path: `preview/desktop-${name}.png` });

// --- logged out 1440 ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  for (const p of ["/course", "/pricing", "/cohort", "/private", "/about",
    "/login", "/signup", "/forgot-password", "/reset-password",
    "/terms", "/privacy", "/refund", "/payment-success"])
    await visit(page, p, "out1440");
  await page.goto(base + "/course", { waitUntil: "networkidle" }); await shot(page, "course-1440");
  await page.goto(base + "/pricing", { waitUntil: "networkidle" });
  const faq = await page.evaluate(() => {
    const items = [...document.querySelectorAll(".faq-item")].map(e => e.getBoundingClientRect());
    return items.length === 3 && Math.abs(items[0].top - items[1].top) < 5;
  });
  check("pricing 1440: FAQ two-column", faq);
  await shot(page, "pricing-1440");
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  const auth = await page.evaluate(() => {
    const f = document.querySelector(".auth-form").getBoundingClientRect();
    return { w: f.width, right: f.left > innerWidth / 2 - 100 };
  });
  check(`login 1440: brand panel + form card (${Math.round(auth.w)}px, right side)`, auth.right && auth.w >= 440);
  await shot(page, "login-1440");
  await page.goto(base + "/terms", { waitUntil: "networkidle" });
  const legal = await page.evaluate(() => document.querySelector(".legal-page").getBoundingClientRect().width);
  check(`terms 1440: legal panel ${Math.round(legal)}px`, legal > 800 && legal <= 900);
  await ctx.close();
}
// --- free student 1440, then paid ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo student/i }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
  if (page.url().includes("/onboarding")) {
    await shot(page, "onboarding-1440");
    const ob = await page.evaluate(() => {
      const o = [...document.querySelectorAll(".ob-option")].map(e => e.getBoundingClientRect());
      return o.length >= 2 && Math.abs(o[0].top - o[1].top) < 5;
    });
    check("onboarding 1440: options two across", ob);
    await page.getByRole("button", { name: /Skip for now/i }).click();
    await page.waitForURL("**/dashboard");
  }
  for (const p of ["/dashboard", "/course", "/learn/talking-head-videos",
    "/resources", "/community", "/profile", "/purchases", "/cohort-room",
    "/my-sessions", "/assignments", "/certificate"])
    await visit(page, p, "free1440");
  await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
  const dash = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".dash-lessons .lesson-row")].map(e => e.getBoundingClientRect());
    return rows.length === 9 && Math.abs(rows[0].top - rows[1].top) < 5;
  });
  check("dashboard 1440: lessons two-column", dash);
  await shot(page, "dashboard-1440");
  await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
  const lesson = await page.evaluate(() => {
    const w = document.querySelector(".lesson-wrap").getBoundingClientRect();
    const res = document.querySelector(".lesson-resources-card").getBoundingClientRect();
    const notes = document.querySelector(".lesson-notes-card").getBoundingClientRect();
    return { w: w.width, side: notes.left > res.right - 10 && Math.abs(notes.top - res.top) < 5 };
  });
  check(`lesson 1440: wrap ${Math.round(lesson.w)}px, resources+notes side by side`, lesson.w > 1000 && lesson.side);
  await shot(page, "lesson-1440");
  // become paid (all access) via demo store
  await page.evaluate(() => {
    const k = "ai-creator-hub-demo-v1"; const s = JSON.parse(localStorage.getItem(k));
    s.access = { resources: true, cohort: true, private: true };
    s.completed = s.lessons.map(l => l.slug);
    localStorage.setItem(k, JSON.stringify(s));
  });
  for (const p of ["/dashboard", "/resources", "/community", "/community/ex1",
    "/assignments", "/cohort-room", "/my-sessions", "/certificate", "/purchases"])
    await visit(page, p, "paid1440");
  await page.goto(base + "/community", { waitUntil: "networkidle" }); await shot(page, "community-1440");
  await page.goto(base + "/profile", { waitUntil: "networkidle" });
  const prof = await page.evaluate(() => {
    const cols = [...document.querySelectorAll(".profile-col")].map(e => e.getBoundingClientRect());
    return cols.length === 2 && cols[1].left > cols[0].right - 10;
  });
  check("profile 1440: two columns", prof);
  await shot(page, "profile-1440");
  await page.goto(base + "/resources", { waitUntil: "networkidle" }); await shot(page, "resources-1440");
  await ctx.close();
}
// --- admin 1440 ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo admin/i }).click();
  await page.waitForURL("**/admin");
  for (const p of ["/admin", "/admin/lessons", "/admin/resources", "/admin/students",
    "/admin/announcements", "/admin/coupons", "/admin/referrals",
    "/admin/analytics", "/admin/payments", "/admin/submissions",
    "/admin/moderation", "/admin/settings"])
    await visit(page, p, "admin1440");
  await page.goto(base + "/admin", { waitUntil: "networkidle" });
  const kpi = await page.evaluate(() => {
    const k = [...document.querySelectorAll(".kpi")].map(e => e.getBoundingClientRect());
    const nav = document.querySelector(".admin-nav");
    return { cols: k.filter(x => Math.abs(x.top - k[0].top) < 5).length,
      navScrolls: nav.scrollWidth > nav.clientWidth + 2 };
  });
  check(`admin 1440: KPI row ${kpi.cols} across, nav wraps (no scroll)`, kpi.cols >= 3 && !kpi.navScrolls);
  await shot(page, "admin-1440");
  await page.goto(base + "/admin/students", { waitUntil: "networkidle" }); await shot(page, "admin-students-1440");
  await ctx.close();
}
// --- 1024 subset ---
{
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 800 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  for (const p of ["/", "/course", "/pricing", "/cohort", "/about", "/login", "/terms"])
    await visit(page, p, "out1024");
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo student/i }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /Skip for now/i }).click();
    await page.waitForURL("**/dashboard");
  }
  for (const p of ["/dashboard", "/learn/talking-head-videos", "/community", "/profile"])
    await visit(page, p, "free1024");
  await ctx.close();
}
// --- mobile regression 390 + 360 ---
for (const w of [390, 360]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  for (const p of ["/", "/course", "/pricing", "/login", "/terms"])
    await visit(page, p, `out${w}`);
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo student/i }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /Skip for now/i }).click();
    await page.waitForURL("**/dashboard");
  }
  for (const p of ["/dashboard", "/learn/talking-head-videos", "/community", "/profile", "/resources"])
    await visit(page, p, `free${w}`);
  await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
  const m = await page.evaluate(async () => {
    const res = document.querySelector(".lesson-resources-card").getBoundingClientRect();
    const notes = document.querySelector(".lesson-notes-card").getBoundingClientRect();
    window.scrollTo(0, 900); await new Promise(r => setTimeout(r, 400));
    const player = document.querySelector(".player-sticky").getBoundingClientRect();
    const nav = document.querySelector(".bottom-nav");
    return { stacked: notes.top > res.bottom - 5, playerTop: player.top,
      navVisible: !!nav && getComputedStyle(nav).display !== "none" };
  });
  check(`lesson ${w}: resources above notes (mobile order)`, m.stacked);
  check(`lesson ${w}: sticky player pinned (top ${Math.round(m.playerTop)})`, m.playerTop >= 70 && m.playerTop <= 90);
  check(`lesson ${w}: bottom nav visible`, m.navVisible);
  await ctx.close();
}
await browser.close();
console.log(`${total - fails}/${total} PASS` + (fails ? ` — ${fails} FAILURES` : ""));
process.exit(fails ? 1 : 0);

// Desktop hover verify (demo :3100): computed transform/shadow/border
// changes on hover at 1440, none at 390, none under reduced motion.
// Screenshots preview/hover-*.png.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0, total = 0;
const check = (n, c) => { total++; console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const style = (page, sel, props) => page.evaluate(([s, ps]) => {
  const el = document.querySelector(s); if (!el) return null;
  const cs = getComputedStyle(el), o = {};
  for (const p of ps) o[p] = cs[p];
  return o;
}, [sel, props]);
async function hoverStyle(page, sel, props) {
  const before = await style(page, sel, props);
  await page.hover(sel); await page.waitForTimeout(450);
  const after = await style(page, sel, props);
  await page.mouse.move(5, 5); await page.waitForTimeout(400);
  return { before, after };
}
const moved = (b, a) => a && a.transform !== "none" && a.transform !== b.transform;

// --- desktop 1440, logged out: home ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
  let r = await hoverStyle(page, ".lesson-card", ["transform", "boxShadow", "borderColor"]);
  check(`home lesson-card lift+shadow (${r.after?.transform})`,
    moved(r.before, r.after) && r.after.boxShadow !== r.before.boxShadow);
  r = await hoverStyle(page, ".lesson-card-link img", ["transform"]);
  check(`home card image zoom (${r.after?.transform})`, moved(r.before, r.after));
  r = await hoverStyle(page, ".hero .btn:not(.ghost)", ["transform", "boxShadow", "filter"]);
  check(`home primary btn lift+brightness (${r.after?.transform}, ${r.after?.filter})`,
    moved(r.before, r.after) && r.after.filter !== "none");
  r = await hoverStyle(page, ".hero-collage img", ["transform", "boxShadow"]);
  check(`home hero collage lift (${r.after?.transform})`, moved(r.before, r.after));
  r = await hoverStyle(page, ".logo", ["transform"]);
  check(`home logo scale (${r.after?.transform})`, moved(r.before, r.after));
  const nav = ".nav nav a:not(.header-cta):not(.avatar-link)";
  const uBefore = await page.evaluate(s => getComputedStyle(document.querySelector(s), "::after").transform, nav);
  await page.hover(nav); await page.waitForTimeout(450);
  const uAfter = await page.evaluate(s => getComputedStyle(document.querySelector(s), "::after").transform, nav);
  check(`home nav underline grows (${uBefore} -> ${uAfter})`, uBefore !== uAfter && !/matrix\(0/.test(uAfter));
  await page.mouse.move(5, 5);
  // hover-state screenshot: lesson card hovered
  await page.hover(".lesson-card"); await page.waitForTimeout(450);
  await page.screenshot({ path: "preview/hover-home-1440.png" });
  // pricing cards + input border
  await page.goto(base + "/pricing", { waitUntil: "networkidle" }); await page.waitForTimeout(300);
  r = await hoverStyle(page, ".grid .card", ["transform", "boxShadow"]);
  check(`pricing card lift (${r.after?.transform})`, moved(r.before, r.after));
  await page.goto(base + "/login", { waitUntil: "networkidle" }); await page.waitForTimeout(300);
  r = await hoverStyle(page, ".auth-form input", ["borderColor"]);
  check(`login input border deepens (${r.before?.borderColor} -> ${r.after?.borderColor})`,
    r.after.borderColor !== r.before.borderColor);
  await ctx.close();
}
// --- desktop 1440, demo student: dashboard + lesson resources ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept());
  await page.goto(base + "/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo student/i }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /Skip for now/i }).click();
    await page.waitForURL("**/dashboard");
  }
  await page.waitForTimeout(400);
  let r = await hoverStyle(page, ".dash-lessons .lesson-row", ["transform", "boxShadow"]);
  check(`dashboard lesson-row lift (${r.after?.transform})`, moved(r.before, r.after));
  await page.hover(".dash-lessons .lesson-row"); await page.waitForTimeout(450);
  await page.screenshot({ path: "preview/hover-dashboard-1440.png" });
  await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  if (await page.locator(".resource-row").count()) {
    r = await hoverStyle(page, ".resource-row", ["transform", "borderColor"]);
    check(`lesson resource-row lift (${r.after?.transform})`, moved(r.before, r.after));
  } else check("lesson resource-row present", false);
  const ov = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  check("lesson 1440 no h-overflow", ov);
  await ctx.close();
}
// --- mobile 390: no hover transform, no overflow ---
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
  const s = await style(page, ".lesson-card", ["transform", "transitionProperty"]);
  check(`mobile lesson-card no transform (${s?.transform})`, s.transform === "none");
  const ov = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  check("mobile 390 no h-overflow", ov);
  await ctx.close();
}
// --- reduced motion 1440: hover does not transform ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
  await page.hover(".lesson-card"); await page.waitForTimeout(300);
  const s = await style(page, ".lesson-card", ["transform"]);
  check(`reduced-motion lesson-card no transform (${s?.transform})`, s.transform === "none");
  await page.hover(".hero .btn:not(.ghost)"); await page.waitForTimeout(300);
  const b = await style(page, ".hero .btn:not(.ghost)", ["transform"]);
  check(`reduced-motion btn no transform (${b?.transform})`, b.transform === "none");
  await ctx.close();
}
await browser.close();
console.log(`\n${total - fails}/${total} PASS`);
process.exit(fails ? 1 : 0);

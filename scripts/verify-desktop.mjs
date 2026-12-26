// Desktop verify (demo :3100): wide layout 1440/1024 home, 1280
// dashboard/pricing/admin/lesson; mobile 390 regression + overflow.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
async function noOverflow(page, label) {
  const r = await page.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth }));
  check(`${label}: no h-overflow (${r.sw}<=${r.iw})`, r.sw <= r.iw);
}
for (const w of [1440, 1024]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const m = await page.evaluate(() => {
    const wrap = document.querySelector(".hero .wrap").getBoundingClientRect();
    const h1 = document.querySelector(".hero h1").getBoundingClientRect();
    const col = document.querySelector(".hero-collage").getBoundingClientRect();
    const cards = [...document.querySelectorAll(".lesson-card")].slice(0, 3).map(e => e.getBoundingClientRect());
    return { wrapW: wrap.width, sideBySide: col.left > h1.right - 10, cardW: cards[0].width,
      threeCol: Math.abs(cards[0].top - cards[2].top) < 5 };
  });
  check(`home ${w}: container ${Math.round(m.wrapW)}px wide`, m.wrapW >= Math.min(1176, w - 64));
  check(`home ${w}: hero two-column`, m.sideBySide);
  check(`home ${w}: lessons 3-col, card ${Math.round(m.cardW)}px`, m.threeCol && m.cardW > 280);
  await noOverflow(page, `home ${w}`);
  await page.screenshot({ path: `preview/desktop-home-${w}.png` });
  await ctx.close();
}
{ // 1280 logged-in pages
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("dialog", d => d.accept());
  await page.goto("http://localhost:3100/pricing", { waitUntil: "networkidle" });
  await noOverflow(page, "pricing 1280");
  await page.screenshot({ path: "preview/desktop-pricing-1280.png" });
  await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo student/i }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /Skip for now/i }).click();
    await page.waitForURL("**/dashboard");
  }
  await page.waitForTimeout(600);
  await noOverflow(page, "dashboard 1280");
  await page.screenshot({ path: "preview/desktop-dashboard-1280.png" });
  await page.goto("http://localhost:3100/course", { waitUntil: "networkidle" });
  const href = await page.locator('a[href^="/learn/"]').first().getAttribute("href");
  await page.goto("http://localhost:3100" + href, { waitUntil: "networkidle" });
  const lw = await page.evaluate(() => document.querySelector(".lesson-wrap").getBoundingClientRect().width);
  check(`lesson 1280: content ${Math.round(lw)}px (<=880 readable)`, lw <= 880 && lw > 800);
  await noOverflow(page, "lesson 1280");
  await ctx.close();
}
{ // mobile regression
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector(".hero h1").getBoundingClientRect();
    const col = document.querySelector(".hero-collage").getBoundingClientRect();
    return { stacked: col.top > h1.bottom };
  });
  check("home 390: hero still stacked (mobile unchanged)", m.stacked);
  await noOverflow(page, "home 390");
  await page.screenshot({ path: "preview/desktop-mobile-home-390.png" });
  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);

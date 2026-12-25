// Sticky player verify (demo :3100, 390px): scroll mid-page -> player
// stuck full-width at top under pill header, resources/notes beneath,
// SAME iframe element (no reload), no floating mini, no h-overflow.
// Screenshot preview/sticky-player.png.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
page.on("dialog", d => d.accept());
await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/);
if (page.url().includes("/onboarding")) {
  await page.getByRole("button", { name: /Skip for now/i }).click();
  await page.waitForURL("**/dashboard");
}
await page.goto("http://localhost:3100/course", { waitUntil: "networkidle" });
const href = await page.locator('a[href^="/learn/"]').first().getAttribute("href");
await page.goto("http://localhost:3100" + href, { waitUntil: "networkidle" });
await page.evaluate(() => {
  const KEY = "ai-creator-hub-demo-v1";
  const s = JSON.parse(localStorage.getItem(KEY));
  s.lessons[0].videoProvider = "youtube"; s.lessons[0].videoId = "abc123XYZ_-";
  s.lowData = false;
  localStorage.setItem(KEY, JSON.stringify(s));
});
await page.reload({ waitUntil: "networkidle" });
await page.waitForSelector(".player-sticky .player iframe");
await page.evaluate(() => {
  const f = document.querySelector(".player-sticky .player iframe");
  f.dataset.marker = "same-element"; window.__src = f.src;
});
check("no floating mini player", await page.locator(".player-mini,.mini-btn").count() === 0);
const before = await page.evaluate(() => {
  const r = document.querySelector(".player-sticky").getBoundingClientRect();
  return { top: r.top, w: r.width };
});
console.log("before scroll", before);
await page.evaluate(() => window.scrollTo(0, 800));
await page.waitForTimeout(600);
const stuck = await page.evaluate(() => {
  const wrap = document.querySelector(".player-sticky");
  const r = wrap.getBoundingClientRect();
  const header = document.querySelector("header.site").getBoundingClientRect();
  const res = document.querySelector(".lesson-resources-card").getBoundingClientRect();
  const f = wrap.querySelector("iframe");
  return { top: r.top, w: r.width, h: r.height, headerBottom: header.bottom,
    resTop: res.top, pos: getComputedStyle(wrap).position,
    marker: f.dataset.marker, srcSame: f.src === window.__src,
    scrollY: window.scrollY,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
});
console.log("scrolled", stuck);
check("position sticky", stuck.pos === "sticky");
check("stuck under header (top 76, header bottom above)", Math.abs(stuck.top - 76) <= 2 && stuck.headerBottom <= stuck.top);
check("full content width (~350 at 390px)", stuck.w > 330 && stuck.w <= 390);
check("16:9", Math.abs(stuck.w / stuck.h - 16 / 9) < 0.05);
check("resources scrolling beneath player", stuck.resTop < stuck.top + stuck.h + 400);
check("same iframe element, src unchanged", stuck.marker === "same-element" && stuck.srcSame);
check("no h-overflow", !stuck.overflow);
await page.screenshot({ path: process.env.HOME + "/workspace/ai-creator-hub-platform/preview/sticky-player.png" });
// Scroll further: player stays pinned at same top
await page.evaluate(() => window.scrollTo(0, 1200));
await page.waitForTimeout(500);
const top2 = await page.evaluate(() =>
  document.querySelector(".player-sticky").getBoundingClientRect().top);
console.log("further scroll top", top2);
check("still pinned after further scroll", Math.abs(top2 - 76) <= 2);
// Save-data click-to-load state also sticky
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.getByLabel(/Save data/i).check();
await page.waitForSelector(".player-sticky .player button");
await page.evaluate(() => window.scrollTo(0, 800));
await page.waitForTimeout(500);
const sdTop = await page.evaluate(() =>
  document.querySelector(".player-sticky").getBoundingClientRect().top);
console.log("save-data stuck top", sdTop);
check("save-data state sticks too", Math.abs(sdTop - 76) <= 2);
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);

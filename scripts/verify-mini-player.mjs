// Mini player verify (demo :3100, 390px): scroll past video -> floating
// mini, SAME iframe element (no reload), expand returns, close dismisses,
// scroll-up re-arms. Screenshot preview/mini-player.png.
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
await page.waitForSelector(".player iframe");
await page.evaluate(() => {
  const f = document.querySelector(".player iframe");
  f.dataset.marker = "same-element"; window.__src = f.src;
});
check("inline before scroll", await page.locator(".player-mini").count() === 0);
await page.evaluate(() => window.scrollTo(0, 1400));
await page.waitForSelector(".player-mini", { timeout: 5000 });
const mini = await page.evaluate(() => {
  const el = document.querySelector(".player-mini");
  const r = el.getBoundingClientRect();
  const pill = document.querySelector(".curriculum-pill").getBoundingClientRect();
  const f = el.querySelector("iframe");
  return { w: r.width, h: r.height, bottom: innerHeight - r.bottom,
    pillTop: pill.top, miniBottom: r.bottom,
    marker: f.dataset.marker, srcSame: f.src === window.__src,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
});
console.log(mini);
check("mini width ~58vw max320", mini.w > 200 && mini.w <= 320);
check("mini 16:9", Math.abs(mini.w / mini.h - 16 / 9) < 0.05);
check("mini above curriculum pill", mini.miniBottom <= mini.pillTop);
check("same iframe element, src unchanged", mini.marker === "same-element" && mini.srcSame);
check("no h-overflow", !mini.overflow);
await page.screenshot({ path: process.env.HOME + "/workspace/ai-creator-hub-platform/preview/mini-player.png" });
// Expand returns inline
await page.getByRole("button", { name: /Expand video/i }).click();
await page.waitForFunction(() => !document.querySelector(".player-mini"), null, { timeout: 5000 });
check("expand returns inline", true);
check("same element after expand", await page.evaluate(() =>
  document.querySelector(".player iframe")?.dataset.marker === "same-element"));
// Scroll down again -> mini; close dismisses; stays dismissed while scrolled
await page.evaluate(() => window.scrollTo(0, 1400));
await page.waitForSelector(".player-mini", { timeout: 5000 });
await page.getByRole("button", { name: /Close mini player/i }).click();
await page.waitForTimeout(400);
check("close dismisses mini", await page.locator(".player-mini").count() === 0);
await page.evaluate(() => window.scrollTo(0, 1600));
await page.waitForTimeout(400);
check("stays dismissed while scrolled down", await page.locator(".player-mini").count() === 0);
// Scroll back up (re-arm) then down -> mini returns
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(500);
await page.evaluate(() => window.scrollTo(0, 1400));
await page.waitForSelector(".player-mini", { timeout: 5000 });
check("re-arms after scroll up", true);
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);

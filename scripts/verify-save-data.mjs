import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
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
// Give lesson 1 a (fake) YouTube id + Save data on, via persisted demo state.
await page.evaluate(() => {
  const KEY = "ai-creator-hub-demo-v1";
  const s = JSON.parse(localStorage.getItem(KEY));
  s.lessons[0].videoProvider = "youtube"; s.lessons[0].videoId = "abc123XYZ_-";
  s.lowData = true;
  localStorage.setItem(KEY, JSON.stringify(s));
});
await page.reload({ waitUntil: "networkidle" });
const body = await page.locator("main").innerText();
console.log("Save data label:", body.includes("Save data"));
console.log("helper:", body.includes("plays at lower quality to save your data"));
console.log("click-to-load:", body.includes("Load video"));
console.log("no Low-data label:", !body.includes("Low-data"));
console.log("overflow:", await page.evaluate(() =>
  document.documentElement.scrollWidth > document.documentElement.clientWidth + 1));
await page.screenshot({ path: process.env.HOME + "/workspace/ai-creator-hub-platform/preview/save-data-lesson.png" });
await browser.close();

// Overflow verify (demo :3100): no horizontal scroll on home/pricing/
// dashboard/lesson at 360/390, dark+light, lesson PAID (Unlocked badge);
// sticky player still sticks; screenshots home 390 + lesson dark 390.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
async function noOverflow(page, label) {
  const r = await page.evaluate(() => ({
    iw: innerWidth, sw: document.documentElement.scrollWidth,
    bad: [...document.querySelectorAll("*")].filter(el => {
      const b = el.getBoundingClientRect();
      return b.width && (b.right > innerWidth + 1 || b.left < -1);
    }).slice(0, 5).map(el => el.tagName + "." + (el.className.baseVal ?? el.className ?? "")),
  }));
  check(`${label}: scrollWidth ${r.sw} <= ${r.iw}`, r.sw <= r.iw && r.bad.length === 0);
  if (r.bad.length) console.log("  offenders:", r.bad);
}
for (const scheme of ["dark", "light"]) {
  for (const w of [360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, colorScheme: scheme });
    const page = await ctx.newPage();
    page.on("dialog", d => d.accept());
    await page.goto("http://localhost:3100/", { waitUntil: "networkidle" });
    await noOverflow(page, `home ${w} ${scheme}`);
    if (scheme === "light" && w === 390)
      await page.screenshot({ path: "preview/overflow-fix-home.png" });
    await page.goto("http://localhost:3100/pricing", { waitUntil: "networkidle" });
    await noOverflow(page, `pricing ${w} ${scheme}`);
    await page.goto("http://localhost:3100/login", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /demo student/i }).click();
    await page.waitForURL(/\/(dashboard|onboarding)/);
    if (page.url().includes("/onboarding")) {
      await page.getByRole("button", { name: /Skip for now/i }).click();
      await page.waitForURL("**/dashboard");
    }
    await noOverflow(page, `dashboard ${w} ${scheme}`);
    await page.goto("http://localhost:3100/course", { waitUntil: "networkidle" });
    const href = await page.locator('a[href^="/learn/"]').first().getAttribute("href");
    await page.goto("http://localhost:3100" + href, { waitUntil: "networkidle" });
    // force PAID state (Unlocked badge, Sam's screenshot) + a video for sticky
    await page.evaluate(() => {
      const KEY = "ai-creator-hub-demo-v1";
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s.access) s.access.resources = true;
      if (s.user) s.user.access = { ...(s.user.access || {}), resources: true };
      s.lessons[0].videoProvider = "youtube"; s.lessons[0].videoId = "abc123XYZ_-";
      s.lowData = false;
      localStorage.setItem(KEY, JSON.stringify(s));
    });
    await page.reload({ waitUntil: "networkidle" });
    const unlocked = await page.locator(".resource-head-meta").innerText().catch(() => "");
    console.log(`  lesson head ${w} ${scheme}:`, JSON.stringify(unlocked.replace(/\s+/g, " ")));
    await noOverflow(page, `lesson(paid) ${w} ${scheme}`);
    if (scheme === "dark" && w === 390)
      await page.screenshot({ path: "preview/overflow-fix-lesson-dark.png" });
    // sticky player still sticks under overflow-x:clip
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(500);
    const stuck = await page.evaluate(() => {
      const el = document.querySelector(".player-sticky");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), pos: getComputedStyle(el).position, y: window.scrollY };
    });
    check(`sticky player ${w} ${scheme} ${JSON.stringify(stuck)}`,
      !!stuck && stuck.pos === "sticky" && Math.abs(stuck.top - 76) <= 2);
    await ctx.close();
  }
}
await browser.close();
console.log(fails ? `\n${fails} FAILURES` : "\nALL PASS");
process.exit(fails ? 1 : 0);

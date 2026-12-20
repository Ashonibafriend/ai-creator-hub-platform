import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
const body = () => page.locator("body").innerText();
const noCount = b => !/question \d|\d\s*of\s*\d|\d+%|60-second|three quick|step \d/i.test(b);

// Signup -> onboarding, one question only, no count anywhere
await page.goto(base + "/signup", { waitUntil: "networkidle" });
await page.fill("#name", "Test Student");
await page.fill("#email", "test@example.com");
await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /Create free account/i }).click();
await page.waitForURL("**/onboarding");
let b = await body();
check("first question only (goal), others hidden",
  /What are you here for/i.test(b) && !/Where are you starting/i.test(b) && !/How much time/i.test(b));
check("no question count on first screen", noCount(b));
check("no Back on first question, Skip visible",
  await page.getByRole("button", { name: /^Back$/i }).count() === 0 &&
  await page.getByRole("button", { name: /Skip for now/i }).count() === 1);
const optH = await page.locator(".ob-option").first().evaluate(el => el.getBoundingClientRect().height);
check("option cards >=56px tall", optH >= 56);
await page.waitForTimeout(500); // let entrance animation settle
await page.screenshot({ path: "preview/onboarding.png" });

// Select -> auto-advance (no Next/Continue button pressed)
await page.getByRole("button", { name: /Grow my channel/i }).click();
await page.getByRole("button", { name: /Some experience/i }).waitFor();
b = await body();
check("auto-advanced to level question", /Where are you starting from/i.test(b));
check("no count on second screen", noCount(b));
check("Back appears from second question",
  await page.getByRole("button", { name: /^Back$/i }).count() === 1);

// Back -> goal again, previous answer still selected
await page.getByRole("button", { name: /^Back$/i }).click();
await page.getByRole("button", { name: /Make money with AI videos/i }).waitFor();
check("back returns to goal question", /What are you here for/i.test(await body()));
check("previous answer kept selected",
  await page.locator(".ob-option.ob-selected").count() === 1);

// Keyboard: arrow down moves focus, Enter selects and auto-advances
await page.locator(".ob-option").first().focus();
await page.keyboard.press("ArrowDown");
const focused = await page.evaluate(() => document.activeElement?.textContent || "");
check("arrow key moves focus to next option", /Grow my channel/i.test(focused));
await page.keyboard.press("Enter");
await page.getByRole("button", { name: /Complete beginner/i }).waitFor();
check("Enter selects and auto-advances", /Where are you starting from/i.test(await body()));

// Level -> time -> final screen (still no count)
await page.getByRole("button", { name: /Complete beginner/i }).click();
await page.getByRole("button", { name: /2–5 hours a week/i }).waitFor();
b = await body();
check("auto-advanced to time question", /How much time can you give it/i.test(b) && noCount(b));
await page.screenshot({ path: "preview/onboarding-time.png" });
await page.getByRole("button", { name: /2–5 hours a week/i }).click();
await page.getByRole("button", { name: /Go to my dashboard/i }).waitFor();
b = await body();
check("final screen: path ready + summary", /Your path is ready/i.test(b) && /Grow my channel/i.test(b) && noCount(b));

// Finish -> dashboard with personalised path
await page.getByRole("button", { name: /Go to my dashboard/i }).click();
await page.waitForURL("**/dashboard");
b = await body();
check("dashboard personalised path after onboarding", /Your path/i.test(b) && /Short Drama/i.test(b));

// Skip path: fresh student skips from first question
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
const p2 = await ctx2.newPage();
await p2.goto(base + "/signup", { waitUntil: "networkidle" });
await p2.fill("#name", "Skip Student");
await p2.fill("#email", "skip@example.com");
await p2.fill("#pw", "secret1");
await p2.getByRole("button", { name: /Create free account/i }).click();
await p2.waitForURL("**/onboarding");
await p2.getByRole("button", { name: /Skip for now/i }).click();
await p2.waitForURL("**/dashboard");
check("skip lands on dashboard", /dashboard|Welcome/i.test(await p2.locator("body").innerText()));

// Reduced motion: still auto-advances
const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const p3 = await ctx3.newPage();
await p3.goto(base + "/signup", { waitUntil: "networkidle" });
await p3.fill("#name", "Calm Student");
await p3.fill("#email", "calm@example.com");
await p3.fill("#pw", "secret1");
await p3.getByRole("button", { name: /Create free account/i }).click();
await p3.waitForURL("**/onboarding");
await p3.getByRole("button", { name: /Personal brand/i }).click();
await p3.getByRole("button", { name: /Advanced/i }).waitFor();
check("reduced-motion auto-advance works", /Where are you starting from/i.test(await p3.locator("body").innerText()));

// All 33 routes 200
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

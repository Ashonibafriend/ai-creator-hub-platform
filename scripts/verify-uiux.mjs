import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };

const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());

// Public home + screenshot
await page.goto(base + "/", { waitUntil: "networkidle" });
check("public home hero", (await page.locator("h1").first().innerText()).includes("create videos with AI"));
check("no bottom nav when logged out", await page.locator(".bottom-nav").count() === 0);
await page.screenshot({ path: "preview/home.png", fullPage: true });

// Login form inline error
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.fill("#email", "not-an-email"); await page.fill("#pw", "x");
await page.getByRole("button", { name: /^Log in$/ }).click();
check("login inline error shown", (await page.locator("body").innerText()).includes("valid email address"));

// Demo student -> dashboard, bottom nav
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL("**/dashboard");
let body = await page.locator("body").innerText();
check("dashboard 0% + steps text", body.includes("0%") && body.includes("0 of 9 steps done"));
const nav = page.locator(".bottom-nav a");
check("bottom nav 5 items", await nav.count() === 5);
check("bottom nav labels", (await page.locator(".bottom-nav").innerText()).replace(/\n/g, " ")
  .match(/Dashboard.*Lessons.*Resources.*Community.*Profile/) !== null);
check("bottom nav active = Dashboard",
  await page.locator('.bottom-nav a[aria-current="page"]').innerText().then(t => t.includes("Dashboard")));
const navBox = await nav.first().boundingBox();
check("bottom nav target >=44px tall", navBox.height >= 44);
const btnBox = await page.getByRole("link", { name: /Start Lesson 1/ }).boundingBox();
check("primary button >=44px tall", btnBox.height >= 44);

// Lesson: complete, aria-pressed, screenshot
await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Mark lesson complete/i }).click();
check("complete toggle aria-pressed",
  await page.getByRole("button", { name: /Completed/ }).getAttribute("aria-pressed") === "true");
await page.screenshot({ path: "preview/lesson.png", fullPage: true });
await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
body = await page.locator("body").innerText();
check("progress 11% 1 of 9", body.includes("11%") && body.includes("1 of 9 lessons completed"));
await page.screenshot({ path: "preview/dashboard-student.png", fullPage: true });

// Pricing unlock -> payment success (SVG seal, no emoji)
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Unlock —/ }).first().click();
await page.waitForURL("**/payment-success**");
body = await page.locator("body").innerText();
check("payment success, no party emoji", body.includes("Payment successful") && !body.includes("🎉"));

// Community: post + like aria-pressed + screenshot
await page.goto(base + "/community", { waitUntil: "networkidle" });
await page.fill("#ptitle", "My first result"); await page.fill("#pbody", "Made my first scene today.");
await page.getByRole("button", { name: /Post to community/ }).click();
body = await page.locator("body").innerText();
check("community post + status", body.includes("My first result") && body.includes("Your post is live"));
await page.locator(".like-btn").first().click();
check("like aria-pressed true", await page.locator(".like-btn").first().getAttribute("aria-pressed") === "true");
await page.screenshot({ path: "preview/community.png", fullPage: true });

// Admin KPIs + admin bottom nav + screenshot
await page.evaluate(() => localStorage.clear());
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
body = await page.locator("body").innerText();
for (const t of ["Total students", "Free → paid conversion", "67%", "Example revenue", "₦26,500",
  "Lessons with video added", "0/9", "example data"])
  check("admin KPI: " + t, body.includes(t));
check("admin bottom nav 5 items", await page.locator(".bottom-nav a").count() === 5);
check("admin pill nav present", await page.locator(".admin-nav a").count() === 7);
await page.screenshot({ path: "preview/dashboard-admin.png", fullPage: true });

// Responsive: no horizontal scroll at 375/768/1024/1440 (home + dashboard)
await page.evaluate(() => localStorage.clear());
for (const w of [375, 768, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  for (const r of ["/", "/course", "/pricing"]) {
    await page.goto(base + r, { waitUntil: "networkidle" });
    const ok = await page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    check(`no h-scroll ${r} @${w}`, ok);
  }
}

// All 29 routes 200
const routes = ["/", "/course", "/pricing", "/cohort", "/private", "/about", "/signup", "/login",
  "/forgot-password", "/dashboard", "/learn/talking-head-videos", "/resources", "/community",
  "/community/ex1", "/profile", "/purchases", "/payment-success", "/cohort-room", "/my-sessions",
  "/admin", "/admin/lessons", "/admin/resources", "/admin/students", "/admin/payments",
  "/admin/moderation", "/admin/settings", "/terms", "/privacy", "/refund"];
let ok = 0;
for (const r of routes) { const res = await page.request.get(base + r); if (res.status() === 200) ok++; else console.log("route FAIL", r, res.status()); }
check(`all 29 routes 200 (${ok}/29)`, ok === 29);
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
console.log(fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECKS FAILED`);
process.exit(fails ? 1 : 0);

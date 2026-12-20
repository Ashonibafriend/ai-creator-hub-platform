import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", e => errors.push(String(e)));
let dialogMsg = "";
page.on("dialog", d => { dialogMsg = d.message(); d.accept(); });

// Pricing page shows real prices, no placeholder labelling
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
let body = await page.locator("body").innerText();
for (const t of ["₦1,500", "₦25,000", "₦65,000", "weekly teaching sessions with Sam"])
  check("pricing shows " + t, body.includes(t));
check("pricing has no placeholder label", !/placeholder/i.test(body));
await page.screenshot({ path: "preview/pricing.png", fullPage: true });

// Demo checkout dialog + amount at ₦1,500 (needs a logged-in student)
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL("**/dashboard");
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Unlock — ₦1,500/ }).click();
await page.waitForURL(/\/payment-success/);
check("checkout dialog ₦1,500, no placeholder", dialogMsg.includes("₦1,500") && !/placeholder/i.test(dialogMsg));
body = await page.locator("body").innerText();
check("payment success shows ₦1,500", body.includes("₦1,500"));

// Cohort + private pages
await page.goto(base + "/cohort", { waitUntil: "networkidle" });
body = await page.locator("body").innerText();
for (const t of ["₦25,000", "Weekly teaching with Sam", "teaches you live every week", "dates are announced"])
  check("cohort shows " + t, body.includes(t));
check("cohort no placeholder label", !/placeholder/i.test(body));
await page.goto(base + "/private", { waitUntil: "networkidle" });
body = await page.locator("body").innerText();
check("private shows ₦65,000", body.includes("₦65,000"));
check("private no placeholder label", !/placeholder/i.test(body));

// Admin KPI example revenue recomputed at real prices + screenshot
await page.evaluate(() => localStorage.clear());
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
body = await page.locator("body").innerText();
for (const t of ["Example revenue", "₦26,500", "₦13,250", "example data", "₦1,500", "₦25,000", "₦65,000"])
  check("admin KPI shows " + t, body.includes(t));
check("admin no placeholder-price label", !/placeholder/i.test(body));
await page.screenshot({ path: "preview/dashboard-admin.png", fullPage: true });

// Admin settings defaults
await page.goto(base + "/admin/settings", { waitUntil: "networkidle" });
const vals = await page.evaluate(() =>
  ["price-resources", "price-cohort", "price-private"].map(id => document.getElementById(id)?.value));
check("settings defaults 1500/25000/65000", JSON.stringify(vals) === JSON.stringify(["1500", "25000", "65000"]));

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
console.log(fails === 0 ? "ALL CHECKS PASSED" : fails + " CHECKS FAILED");
process.exit(fails ? 1 : 0);

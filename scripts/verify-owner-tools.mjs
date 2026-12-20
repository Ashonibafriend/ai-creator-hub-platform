import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());
const body = () => page.locator("body").innerText();

// 0. Admin creates segment-targeted announcements first
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
await page.goto(base + "/admin/announcements", { waitUntil: "networkidle" });
let b = await body();
check("announcements page: in-app only, no email", /In-app only/.test(b) && /no email is ever sent/i.test(b));
await page.fill("#ann-title", "Paid students only test");
await page.fill("#ann-body", "Only paid students should see this.");
await page.selectOption("#ann-segment", "paid");
await page.getByRole("button", { name: /Publish announcement/i }).click();
await page.waitForTimeout(300);
check("paid announcement published", /Announcement published/.test(await body()));
await page.fill("#ann-title", "Free students only test");
await page.fill("#ann-body", "Only free students should see this.");
await page.selectOption("#ann-segment", "free");
await page.getByRole("button", { name: /Publish announcement/i }).click();
await page.waitForTimeout(300);
await page.screenshot({ path: "preview/announcements.png", fullPage: true });

// 1. Signup through a referral link (free user)
await page.goto(base + "/signup?ref=ADAEZE-EX01", { waitUntil: "networkidle" });
b = await body();
check("referral invite recognised at signup", /invited by/i.test(b) && /Adaeze/.test(b));
await page.fill("#name", "Owner Test");
await page.fill("#email", "owner-test@example.com");
await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /Create free account/i }).click();
await page.waitForURL("**/onboarding");
await page.getByRole("button", { name: /Skip for now/i }).click();
await page.waitForURL("**/dashboard");
b = await body();
check("free user sees free + all announcements, NOT paid-only",
  /Free students only test/.test(b) && /Example announcement/.test(b) && !/Paid students only test/.test(b));
await page.screenshot({ path: "preview/announcement-dashboard.png", fullPage: true });
await page.getByRole("button", { name: /Dismiss announcement: Example announcement/i }).click();
await page.waitForTimeout(300);
check("announcement dismiss works", !/Example announcement — welcome/.test(await body()));
b = await body();
check("referral card with own link, no reward promised",
  /Invite a friend/.test(b) && /ref=[A-Z]+-[A-Z0-9]{4}/.test(b) && /tracking only/i.test(b));

// 2. Coupons on pricing: invalid / expired / wrong offer / valid discount
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
await page.fill("#coupon-resources", "NOPE123");
await page.getByRole("button", { name: /Apply code/i }).click();
await page.waitForTimeout(200);
check("invalid coupon error", /not valid/.test(await body()));
await page.fill("#coupon-resources", "EXPIRED500");
await page.getByRole("button", { name: /Apply code/i }).click();
await page.waitForTimeout(200);
check("expired coupon error", /has expired/.test(await body()));
await page.fill("#coupon-resources", "FULLCODE");
await page.getByRole("button", { name: /Apply code/i }).click();
await page.waitForTimeout(200);
check("wrong-offer coupon error", /does not apply/.test(await body()));
await page.fill("#coupon-resources", "EXAMPLE10");
await page.getByRole("button", { name: /Apply code/i }).click();
await page.waitForTimeout(200);
b = await body();
check("valid coupon shows discounted total ₦1,350", /EXAMPLE10/.test(b) && /₦1,350/.test(b));

// 3. Buy at discounted price -> order bump -> add cohort
await page.getByRole("button", { name: /Unlock — ₦1,350/ }).click();
await page.waitForURL(/\/payment-success/);
b = await body();
check("payment success at discounted amount", /₦1,350/.test(b));
check("order bump shown, example price labelled",
  /One-time offer/.test(b) && /Example price/.test(b) && /₦20,000/.test(b) && /add my cohort seat/i.test(b));
await page.getByRole("button", { name: /add my cohort seat/i }).click();
await page.waitForURL(/product=cohort/);
b = await body();
check("order bump purchase unlocks cohort", /1-Month Cohort/.test(b) && /₦20,000/.test(b));
await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
b = await body();
check("paid user now sees paid-only, NOT free-only announcement",
  /Paid students only test/.test(b) && !/Free students only test/.test(b));
check("dashboard cohort access active", /You are in/.test(b));

// 4. Admin: CRM search/filter/grant/revoke/export
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
await page.goto(base + "/admin/students", { waitUntil: "networkidle" });
b = await body();
check("CRM lists example + referred signup", /Adaeze/.test(b) && /Owner Test/.test(b));
await page.fill("#crm-search", "adaeze");
await page.waitForTimeout(200);
b = await body();
check("CRM search filters", /Adaeze/.test(b) && !/Ibrahim/.test(b));
await page.fill("#crm-search", "");
await page.getByRole("button", { name: /^Free \(/ }).click();
await page.waitForTimeout(200);
b = await body();
check("CRM free segment", /Adaeze/.test(b) && /Tunde/.test(b) && !/Ibrahim/.test(b));
await page.getByRole("button", { name: /^All students \(/ }).click();
await page.waitForTimeout(200);
const adaezeRow = page.locator("tr", { hasText: "Adaeze" }).first();
await adaezeRow.getByRole("button", { name: /Details/i }).click();
await page.waitForTimeout(200);
b = await body();
check("CRM detail: goal/referral/purchases", /Make money with AI videos/.test(b) && /ADAEZE-EX01/.test(b));
await page.screenshot({ path: "preview/crm.png", fullPage: true });
await page.getByRole("button", { name: /Grant Resources/i }).click();
await page.waitForTimeout(200);
check("CRM grant works", /granted to Example Student — Adaeze/.test(await body()));
await page.getByRole("button", { name: /Revoke Resources/i }).click();
await page.waitForTimeout(200);
check("CRM revoke works", /removed from Example Student — Adaeze/.test(await body()));
const dl = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
await page.getByRole("button", { name: /Export these .* to CSV/i }).click();
const download = await dl;
check("CRM CSV export downloads", !!download && /\.csv$/.test(download.suggestedFilename()));

// 5. Admin: coupons create + order bump configurable
await page.goto(base + "/admin/coupons", { waitUntil: "networkidle" });
b = await body();
check("coupons page lists examples + bump config",
  /EXAMPLE10/.test(b) && /EXPIRED500/.test(b) && /Order bump/.test(b) && /Example price below/.test(b));
await page.fill("#cpn-code", "LAUNCH20");
await page.fill("#cpn-value", "20");
await page.getByRole("button", { name: /Create coupon/i }).click();
await page.waitForTimeout(300);
check("coupon created", /Coupon LAUNCH20 created/.test(await body()));
await page.fill("#bump-price", "21000");
await page.waitForTimeout(300);
await page.reload({ waitUntil: "networkidle" });
check("order bump price configurable + saved",
  await page.locator("#bump-price").inputValue() === "21000");
await page.screenshot({ path: "preview/coupons.png", fullPage: true });

// 6. Admin: referrals report + reward off
await page.goto(base + "/admin/referrals", { waitUntil: "networkidle" });
b = await body();
check("referral report shows referrer + conversions",
  /Adaeze/.test(b) && /Referred signups/.test(b) && /Referred students who paid/.test(b));
check("referral reward off by default", /Off by default — tracking only/.test(b));

// 7. Admin: funnel analytics + ranges
await page.goto(base + "/admin/analytics", { waitUntil: "networkidle" });
b = await body();
check("funnel renders all steps with conversions",
  /Visitors/.test(b) && /Free signups/.test(b) && /Completed Lesson 1/.test(b)
  && /Paid Resources/.test(b) && /Joined the cohort/.test(b) && /% of the previous step/.test(b));
await page.getByRole("button", { name: /Last 7 days/i }).click();
await page.waitForTimeout(200);
check("funnel 7-day range switches", /Visitors/.test(await body()));
await page.getByRole("button", { name: /All time/i }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: "preview/analytics.png", fullPage: true });

// 8. All 37 routes 200, no overflow, no errors
const routes = ["/", "/course", "/pricing", "/cohort", "/private", "/about", "/signup", "/login",
  "/forgot-password", "/dashboard", "/learn/talking-head-videos", "/resources", "/community",
  "/community/ex1", "/profile", "/purchases", "/payment-success", "/cohort-room", "/my-sessions",
  "/admin", "/admin/lessons", "/admin/resources", "/admin/students", "/admin/payments",
  "/admin/moderation", "/admin/settings", "/terms", "/privacy", "/refund",
  "/onboarding", "/assignments", "/certificate", "/admin/submissions",
  "/admin/announcements", "/admin/coupons", "/admin/referrals", "/admin/analytics"];
let ok = 0;
for (const r of routes) { const res = await page.request.get(base + r); if (res.status() === 200) ok++; else console.log("route FAIL", r, res.status()); }
check(`all 37 routes 200 (${ok}/37)`, ok === 37);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check("no horizontal overflow at 390px", !overflow);
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
console.log(fails === 0 ? "ALL CHECKS PASSED" : fails + " CHECKS FAILED");
process.exit(fails ? 1 : 0);

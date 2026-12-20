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

// 1. New student: welcome expanded at the very top, text only (no video yet)
await page.goto(base + "/signup", { waitUntil: "networkidle" });
await page.fill("#name", "Adaeze Tester");
await page.fill("#email", "adaeze-welcome@example.com");
await page.fill("#pw", "secret1");
await page.getByRole("button", { name: /Create free account/i }).click();
await page.waitForURL("**/onboarding");
await page.getByRole("button", { name: /Skip for now/i }).click();
await page.waitForURL("**/dashboard");
await page.waitForTimeout(300);
let b = await body();
check("personalised greeting with first name", /Welcome, Adaeze — a message from Sam/.test(b));
check("welcome heading + draft text (9 lessons, ₦1,500, open order)",
  /Welcome to AI Creator Hub/.test(b) && /9 lessons/.test(b)
  && /₦1,500/.test(b) && /any order/.test(b));
check("welcome is above announcements and progress",
  b.indexOf("Welcome to AI Creator Hub") < b.indexOf("Example announcement")
  && b.indexOf("Welcome to AI Creator Hub") < b.indexOf("Your progress"));
check("text-only state: no video player or poster",
  await page.locator(".welcome-card iframe, .welcome-card video, .welcome-poster").count() === 0);
await page.screenshot({ path: "preview/welcome-dashboard.png" });

// 2. Dismiss -> slim bar (persists on reload) -> reopen -> expanded again
await page.getByRole("button", { name: /Collapse welcome message/i }).click();
await page.waitForTimeout(300);
b = await body();
check("dismissed: slim bar only, message text gone",
  /Welcome message from Sam/.test(b) && !/glad you are here/.test(b));
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(300);
b = await body();
check("dismissal persists after reload", /Welcome message from Sam/.test(b) && !/glad you are here/.test(b));
await page.getByRole("button", { name: /Open welcome message/i }).click();
await page.waitForTimeout(300);
check("reopen from slim bar shows full message", /glad you are here/.test(await body()));
await page.getByRole("button", { name: /Collapse welcome message/i }).click();
await page.waitForTimeout(300);

// 3. Admin edits heading/text and adds a video; preview + persistence
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
await page.goto(base + "/admin/settings", { waitUntil: "networkidle" });
b = await body();
check("admin: draft label + text-only status + preview greeting",
  /Draft text/.test(b) && /No video yet — students see text only/.test(b)
  && /Welcome, Student — a message from Sam/.test(b));
await page.fill("#welcome-heading", "Start here, {name}");
await page.fill("#welcome-body", "Custom welcome text for {name}. Resources are {price} when you are ready.");
await page.fill("#welcome-video", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
await page.waitForTimeout(300);
b = await body();
check("admin: video set status, draft label cleared, preview updated",
  /Video set — tap-to-play/.test(b) && /Your text/.test(b)
  && /Custom welcome text for Student/.test(b) && /₦1,500/.test(b));
check("admin preview: poster shown, player not loaded until tap",
  await page.locator(".welcome-poster").count() === 1
  && await page.locator(".welcome-card iframe").count() === 0);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(300);
check("admin edit persists after reload",
  await page.inputValue("#welcome-heading") === "Start here, {name}"
  && /dQw4w9WgXcQ/.test(await page.inputValue("#welcome-video")));

// 4. Student: edited message re-shows expanded, video click-to-play
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL("**/dashboard");
await page.waitForTimeout(300);
b = await body();
check("edited message re-expanded for student, placeholders filled",
  /Start here, Demo/.test(b) && /Custom welcome text for Demo/.test(b) && /₦1,500/.test(b));
check("video poster present, no iframe before tap (no data burn)",
  await page.locator(".welcome-poster").count() === 1
  && await page.locator(".welcome-card iframe").count() === 0);
await page.getByRole("button", { name: /Play welcome video/i }).click();
await page.waitForTimeout(500);
const src = await page.locator(".welcome-card iframe").getAttribute("src").catch(() => "");
check("tap loads YouTube embed with autoplay", /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(src || "") && /autoplay=1/.test(src || ""));

// 5. Admin switches it off -> student sees neither card nor slim bar
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
await page.goto(base + "/admin/settings", { waitUntil: "networkidle" });
await page.locator("label.toggle-row input[type=checkbox]").first().uncheck();
await page.waitForTimeout(300);
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL("**/dashboard");
await page.waitForTimeout(300);
b = await body();
check("switched off: no welcome card or bar for student",
  !/Custom welcome text/.test(b) && await page.locator(".welcome-bar").count() === 0);

// 6. All 37 routes 200, no overflow, no errors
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

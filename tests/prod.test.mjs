// Production wiring tests: row mapping + hydrate/diff-sync against a
// MOCKED Supabase REST layer. No real credentials, no network.
import { test } from "node:test";
import assert from "node:assert";
import { lessonFromRow, hydrate, syncDiff } from "../lib/prod.ts";

const LESSON = { id: "l1", slug: "talking-head-videos", position: 1,
  title: "Talking Head Videos", subtitle: "Clone Yourself",
  body: { intro: ["hi"], steps: [["Idea", "x"]] },
  video_provider: "vimeo", video_id: "123", image_url: "/images/lessons/hero-1.jpg" };

test("lesson row maps to UI lesson", () => {
  const l = lessonFromRow(LESSON);
  assert.equal(l.n, 1); assert.equal(l.videoProvider, "vimeo");
  assert.deepEqual(l.intro, ["hi"]); assert.deepEqual(l.steps, [["Idea", "x"]]);
  assert.deepEqual(l.definitionPoints, []);
});

function mockRest(tables) {
  const writes = [];
  return { writes,
    select: async (t, q) => { writes.push(["select", t, q]); return tables[t] || []; },
    insert: async (t, row) => { writes.push(["insert", t, row]); return [row]; },
    upsert: async (t, row, c) => { writes.push(["upsert", t, row, c]); return [row]; },
    update: async (t, q, patch) => { writes.push(["update", t, q, patch]); },
    remove: async (t, q) => { writes.push(["remove", t, q]); },
  };
}
const base = () => ({ user: null, onboarding: null, started: [], notes: {},
  playback: {}, lastLesson: "", lowData: false, submissions: [], certificate: null,
  access: { resources: false, cohort: false, private: false }, completed: [],
  lessons: [], resources: [], posts: [], comments: [], purchases: [], bookings: [],
  students: [], announcements: [], dismissedAnnouncements: [], coupons: [],
  events: [], referralCode: "", referredBy: "", welcomeDismissedFor: "",
  settings: { prices: { resources: 1500, cohort: 25000, private: 65000 },
    cohortStart: "", cohortEnd: "", highlevelLocationId: "", highlevelConnected: false,
    orderBump: { enabled: true, price: 20000, headline: "example" },
    referralReward: { enabled: false, note: "" },
    welcome: { enabled: true, heading: "h", body: "b", videoProvider: "youtube",
      videoId: "", draft: true, updatedAt: "draft" } } });

test("hydrate: paid student, no example data, bump off until set in DB", async () => {
  const rest = mockRest({
    lessons: [LESSON],
    settings: [{ key: "prices", value: { resources: 1500, cohort: 25000, private: 65000 } }],
    profiles: [{ id: "u1", name: "Ada", email: "ada@example.com", role: "student",
      goal: "money", onboarding_completed_at: "2026-12-24T00:00:00Z",
      referral_code: "ADA-1234", welcome_dismissed_for: "" }],
    access_grants: [{ user_id: "u1", product: "resources" }],
    lesson_progress: [{ user_id: "u1", lesson_id: "l1" }],
    payments: [{ id: "p1", user_id: "u1", product: "resources", amount_kobo: 150000,
      status: "success", reference: "ACH-1", email: "ada@example.com",
      created_at: "2026-12-24T00:00:00Z" }],
  });
  const s = await hydrate(rest, base(), { id: "u1", email: "ada@example.com" });
  assert.equal(s.user.role, "student");
  assert.equal(s.access.resources, true);
  assert.equal(s.access.cohort, false);
  assert.deepEqual(s.completed, ["talking-head-videos"]);
  assert.equal(s.purchases[0].amount, 1500);
  assert.equal(s.settings.orderBump.enabled, false); // example never live
  assert.equal(s.students.length, 0); assert.equal(s.coupons.length, 0);
  assert.equal(s.onboarding.done, true);
});

test("hydrate: visitor sees lesson catalog + prices, no body/video/user data", async () => {
  const catalogRow = { id: "l1", slug: "talking-head-videos", position: 1,
    title: "Talking Head Videos", subtitle: "Clone Yourself", step_count: 6,
    image_url: "/images/lessons/hero-1.jpg" };
  const rest = mockRest({ lesson_catalog: [catalogRow], lessons: [LESSON], settings: [] });
  const s = await hydrate(rest, base(), null);
  assert.equal(s.lessons.length, 1); assert.equal(s.user, null);
  assert.equal(s.settings.prices.resources, 1500);
  // Gate: no written body, no video id/provider payload for visitors.
  assert.deepEqual(s.lessons[0].intro, []); assert.deepEqual(s.lessons[0].steps, []);
  assert.equal(s.lessons[0].stepCount, 6); assert.equal(s.lessons[0].videoId, "");
  assert.deepEqual(s.resourceCatalog, []);
  const selects = rest.writes.filter(w => w[0] === "select");
  assert.ok(!selects.some(w => w[1] === "lessons" && /select=\*/.test(w[2] || "")),
    JSON.stringify(selects));
  assert.ok(!selects.some(w => w[1] === "resource_catalog"));
});

test("diff sync: progress, note, post, like, submission, settings, grant", async () => {
  const rest = mockRest({
    lessons: [LESSON], settings: [],
    profiles: [{ id: "u1", name: "Ada", email: "ada@example.com", role: "admin",
      referral_code: "ADA-1234" }],
    access_grants: [], lesson_progress: [],
    profiles_all: [],
  });
  const prev = await hydrate(rest, base(), { id: "u1", email: "ada@example.com" });
  rest.writes.length = 0;
  const next = structuredClone(prev);
  next._lessonIds = prev._lessonIds;
  next.completed = ["talking-head-videos"];
  next.notes = { "talking-head-videos": "my note" };
  next.posts = [{ id: "post1", author: "Ada", title: "Hi", body: "b",
    category: "Win", likes: ["u1"], createdAt: new Date().toISOString() }];
  next.submissions = [{ id: "sub1", lessonSlug: "talking-head-videos",
    studentName: "Ada", email: "ada@example.com", url: "https://x.example/v",
    note: "", status: "pending", feedback: "", featured: false,
    createdAt: new Date().toISOString() }];
  next.settings = { ...next.settings, prices: { ...next.settings.prices, resources: 2000 } };
  next.students = [{ id: "u2", name: "Bola", email: "b@example.com",
    products: ["resources"], progress: 0, goal: "", level: "", joined: "2026-12-24",
    lastActive: "2026-12-24", referralCode: "BOLA-1", referredBy: "", purchases: [] }];
  prev.students = [{ ...next.students[0], products: [] }];
  next.events = [{ id: "e1", type: "lesson_complete", at: new Date().toISOString(),
    lessonSlug: "talking-head-videos" },
    { id: "e2", type: "purchase", at: new Date().toISOString(), product: "resources" }];
  await syncDiff(rest, prev, next);
  const kinds = rest.writes.map(w => `${w[0]}:${w[1]}`);
  assert.ok(kinds.includes("upsert:lesson_progress"), kinds.join(","));
  assert.ok(kinds.includes("upsert:lesson_notes"));
  assert.ok(kinds.includes("insert:community_posts"));
  assert.ok(kinds.includes("upsert:community_likes"));
  assert.ok(kinds.includes("insert:submissions"));
  assert.ok(kinds.includes("upsert:settings"));
  assert.ok(kinds.includes("upsert:access_grants"));
  // purchase events are server-side only — exactly one event insert
  assert.equal(rest.writes.filter(w => w[1] === "events").length, 1);
});

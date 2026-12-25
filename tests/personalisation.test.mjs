// Personalisation tests: theme/accent validation + init script, and
// production hydrate/sync of avatar/theme/accent incl. Google adoption
// and graceful behaviour before personalisation.sql has run.
import { test } from "node:test";
import assert from "node:assert";
import { isTheme, isAccent, ACCENTS, PERSONALISATION_INIT_SCRIPT }
  from "../lib/personalisation.ts";
import { hydrate, syncDiff, postFromRow } from "../lib/prod.ts";

test("theme/accent validators + 6 curated accents", () => {
  assert.equal(ACCENTS.length, 6);
  assert.ok(isTheme("system") && isTheme("dark") && !isTheme("blue"));
  assert.ok(isAccent("brown") && isAccent("terracotta") && !isAccent("neon"));
  assert.match(PERSONALISATION_INIT_SCRIPT, /prefers-color-scheme: dark/);
});

const base = () => ({ user: null, onboarding: null, started: [], notes: {},
  playback: {}, lastLesson: "", lowData: false, submissions: [], certificate: null,
  access: { resources: false, cohort: false, private: false }, completed: [],
  lessons: [], resources: [], posts: [], comments: [], purchases: [], bookings: [],
  students: [], announcements: [], dismissedAnnouncements: [], coupons: [],
  events: [], referralCode: "", referredBy: "", welcomeDismissedFor: "",
  settings: { prices: { resources: 1500, cohort: 25000, private: 65000 },
    cohortStart: "", cohortEnd: "", highlevelLocationId: "",
    highlevelConnected: false, orderBump: { enabled: false, price: 0, headline: "" },
    referralReward: { enabled: false, note: "" }, welcome: {} } });
function mockRest(tables) {
  const writes = [];
  return { writes,
    select: async (t) => tables[t] || [],
    insert: async (t, row) => { writes.push(["insert", t, row]); return [row]; },
    upsert: async (t, row, c) => { writes.push(["upsert", t, row, c]); return [row]; },
    update: async (t, q, patch) => { writes.push(["update", t, q, patch]); },
    remove: async (t, q) => { writes.push(["remove", t, q]); } };
}

test("hydrate reads avatar/theme/accent; missing columns degrade", async () => {
  const rest = mockRest({ profiles: [{ id: "u1", name: "Ada", email: "a@x.com",
    role: "student", avatar_url: "https://img/a.webp", theme: "dark", accent: "plum" }] });
  const s = await hydrate(rest, base(), { id: "u1", email: "a@x.com" });
  assert.equal(s.user.avatarUrl, "https://img/a.webp");
  assert.equal(s.user.theme, "dark"); assert.equal(s.user.accent, "plum");
  const rest2 = mockRest({ profiles: [{ id: "u1", name: "Ada",
    email: "a@x.com", role: "student" }] }); // pre-SQL profile
  const s2 = await hydrate(rest2, base(), { id: "u1", email: "a@x.com" });
  assert.equal(s2.user.avatarUrl, undefined);
  assert.equal(s2.user.theme, undefined);
});

test("first Google login adopts name + Gmail photo only when empty", async () => {
  const rest = mockRest({ profiles: [{ id: "u1", name: "", email: "a@gmail.com",
    role: "student" }] });
  const s = await hydrate(rest, base(), { id: "u1", email: "a@gmail.com",
    name: "Ada Lovelace", avatarUrl: "https://lh3.googleusercontent.com/p" });
  assert.equal(s.user.name, "Ada Lovelace");
  assert.match(s.user.avatarUrl, /googleusercontent/);
  const patch = rest.writes.find(w => w[1] === "profiles" && w[3].avatar_url);
  assert.ok(patch, "adoption persisted to profile");
  const rest2 = mockRest({ profiles: [{ id: "u1", name: "Chosen Name",
    email: "a@gmail.com", role: "student", avatar_url: "https://img/mine.webp" }] });
  const s2 = await hydrate(rest2, base(), { id: "u1", email: "a@gmail.com",
    name: "Google Name", avatarUrl: "https://lh3.googleusercontent.com/p" });
  assert.equal(s2.user.name, "Chosen Name");
  assert.equal(s2.user.avatarUrl, "https://img/mine.webp");
});

test("sync writes personalisation in its own isolated update", async () => {
  const prev = base(); prev.user = { id: "u1", name: "Ada", email: "a@x.com", role: "student" };
  const next = structuredClone(prev);
  next.user = { ...prev.user, avatarUrl: "https://img/a.webp", theme: "dark", accent: "navy" };
  const rest = mockRest({});
  await syncDiff(rest, prev, next);
  const w = rest.writes.find(x => x[1] === "profiles" && x[3].theme === "dark");
  assert.ok(w); assert.equal(w[3].accent, "navy");
  assert.equal(w[3].avatar_url, "https://img/a.webp");
});

test("post row carries author avatar snapshot", () => {
  const p = postFromRow({ id: "p1", author_id: "u1", author_name: "Ada",
    author_avatar: "https://img/a.webp", title: "t", body: "b",
    created_at: "2026-12-25" }, []);
  assert.equal(p.authorAvatar, "https://img/a.webp");
});

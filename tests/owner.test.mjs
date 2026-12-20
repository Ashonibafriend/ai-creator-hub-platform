import { test } from "node:test";
import assert from "node:assert";
// Node 24 strips types, so we can import the TS module directly.
import { announcementMatches, couponError, discountedPrice, funnelSteps,
  inSegment, referralCodeFor } from "../lib/owner.ts";

const NOW = new Date("2026-12-20T12:00:00Z").getTime();
const student = (products, lastActive = "2026-12-20") => ({ products, lastActive });

test("CRM segments", () => {
  assert.equal(inSegment(student([]), "free", NOW), true);
  assert.equal(inSegment(student(["resources"]), "paid", NOW), true);
  assert.equal(inSegment(student(["cohort"]), "paid", NOW), false);
  assert.equal(inSegment(student(["cohort"]), "cohort", NOW), true);
  assert.equal(inSegment(student(["private"]), "private", NOW), true);
  assert.equal(inSegment(student([], "2026-11-01"), "inactive", NOW), true);
  assert.equal(inSegment(student([], "2026-12-19"), "inactive", NOW), false);
});

test("announcement targeting", () => {
  const free = { resources: false, cohort: false, private: false };
  const paid = { resources: true, cohort: false, private: false };
  const cohort = { resources: false, cohort: true, private: false };
  assert.equal(announcementMatches("all", free), true);
  assert.equal(announcementMatches("free", free), true);
  assert.equal(announcementMatches("free", paid), false);
  assert.equal(announcementMatches("paid", paid), true);
  assert.equal(announcementMatches("paid", cohort), true);
  assert.equal(announcementMatches("cohort", paid), false);
  assert.equal(announcementMatches("inactive", free), false);
});

const coupon = (patch = {}) => ({ id: "1", code: "TEST10", kind: "percent", value: 10,
  product: "resources", expiresAt: "", maxUses: 0, used: 0, active: true, ...patch });

test("coupon validation: valid, invalid, wrong offer, expired, exhausted, off", () => {
  assert.equal(couponError(coupon(), "resources", NOW), null);
  assert.match(couponError(undefined, "resources", NOW), /not valid/);
  assert.match(couponError(coupon(), "cohort", NOW), /does not apply/);
  assert.match(couponError(coupon({ expiresAt: "2025-01-31" }), "resources", NOW), /expired/);
  assert.match(couponError(coupon({ maxUses: 5, used: 5 }), "resources", NOW), /limit/);
  assert.match(couponError(coupon({ active: false }), "resources", NOW), /not active/);
  assert.equal(couponError(coupon({ product: "any" }), "private", NOW), null);
});

test("discounted price percent and fixed, never below zero", () => {
  assert.equal(discountedPrice(1500, coupon()), 1350);
  assert.equal(discountedPrice(1500, coupon({ kind: "fixed", value: 500 })), 1000);
  assert.equal(discountedPrice(1500, coupon({ kind: "fixed", value: 9999 })), 0);
});

test("funnel steps with conversions and range filter", () => {
  const ev = (type, daysAgo, extra = {}) => ({ id: Math.random() + "", type,
    at: new Date(NOW - daysAgo * 86400000).toISOString(), ...extra });
  const events = [
    ...Array.from({ length: 100 }, () => ev("page_view", 1)),
    ...Array.from({ length: 50 }, () => ev("page_view", 20)),
    ...Array.from({ length: 40 }, () => ev("signup", 1)),
    ...Array.from({ length: 20 }, () => ev("lesson_complete", 1, { lessonSlug: "talking-head-videos" })),
    ...Array.from({ length: 5 }, () => ev("lesson_complete", 1, { lessonSlug: "ugc-videos" })),
    ...Array.from({ length: 10 }, () => ev("purchase", 1, { product: "resources" })),
    ...Array.from({ length: 2 }, () => ev("purchase", 1, { product: "cohort" })),
  ];
  const all = funnelSteps(events, 0, NOW);
  assert.deepEqual(all.map(s => s.count), [150, 40, 20, 10, 2]);
  assert.equal(all[1].pctOfPrev, 27);
  const week = funnelSteps(events, 7, NOW);
  assert.deepEqual(week.map(s => s.count), [100, 40, 20, 10, 2]);
  assert.equal(week[4].pctOfPrev, 20);
});

test("referral code is stable and shareable", () => {
  assert.equal(referralCodeFor("adaeze@example.com"), referralCodeFor("adaeze@example.com"));
  assert.match(referralCodeFor("adaeze@example.com"), /^ADAEZE-[A-Z0-9]{4}$/);
});

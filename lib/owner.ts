// Owner tools (approved by Sam 2026-12-20, all ₦0 extra — own database
// only, no paid services, no announcement emails): student CRM, in-app
// announcements, coupons + order bump, referral tracking (no reward
// promised), funnel analytics from first-party events.
// Pure helpers live here so they are unit-tested (tests/owner.test.mjs)
// and shared by demo UI + server checkout validation.
import type { ProductId } from "./config";

export type Segment = "all" | "free" | "paid" | "cohort" | "private" | "inactive";
export const SEGMENTS: { id: Segment; label: string }[] = [
  { id: "all", label: "All students" },
  { id: "free", label: "Free" },
  { id: "paid", label: "Paid (Resources)" },
  { id: "cohort", label: "Cohort" },
  { id: "private", label: "Private" },
  { id: "inactive", label: "Inactive (30+ days)" },
];

export interface StudentPurchase { product: ProductId; amount: number; date: string; couponCode?: string }
export interface CrmStudent {
  id: string; name: string; email: string;
  products: ProductId[];              // access owned (resources/cohort/private)
  progress: number;                   // lessons completed, 0–9
  goal: string; level: string;
  joined: string;                     // ISO date
  lastActive: string;                 // ISO date
  referralCode: string;               // this student's own share code
  referredBy: string;                 // code of whoever invited them ("" = none)
  purchases: StudentPurchase[];
  example?: boolean;
}
export const accessLabel = (st: Pick<CrmStudent, "products">) =>
  st.products.length === 0 ? "Free"
    : st.products.map(p => p === "resources" ? "Resources + Community"
      : p === "cohort" ? "Cohort" : "Private").join(" · ");

const DAY = 86400000;
export function inSegment(st: CrmStudent, seg: Segment, now = Date.now()): boolean {
  switch (seg) {
    case "all": return true;
    case "free": return st.products.length === 0;
    case "paid": return st.products.includes("resources");
    case "cohort": return st.products.includes("cohort");
    case "private": return st.products.includes("private");
    case "inactive": return now - new Date(st.lastActive).getTime() > 30 * DAY;
  }
}
// Announcement targeting: which students see a message aimed at a segment.
// "paid" = Resources+Community; cohort/private students also count as paid
// for announcements (they paid more, not less).
export function announcementMatches(segment: Segment, access: Record<ProductId, boolean>): boolean {
  switch (segment) {
    case "all": return true;
    case "free": return !access.resources && !access.cohort && !access.private;
    case "paid": return access.resources || access.cohort || access.private;
    case "cohort": return access.cohort;
    case "private": return access.private;
    case "inactive": return false; // announcements never target inactive (they are not here to read)
  }
}

export interface Announcement {
  id: string; title: string; body: string; segment: Segment;
  active: boolean; expiresAt: string; // "" = no expiry
  createdAt: string; example?: boolean;
}
export const announcementLive = (a: Announcement, now = Date.now()) =>
  a.active && (!a.expiresAt || new Date(a.expiresAt).getTime() > now);

export interface Coupon {
  id: string; code: string;
  kind: "percent" | "fixed"; value: number; // % off, or ₦ off
  product: ProductId | "any";
  expiresAt: string;                        // "" = no expiry
  maxUses: number;                          // 0 = unlimited
  used: number;
  active: boolean; example?: boolean;
}
// Returns an error message, or null when the coupon can be used.
export function couponError(c: Coupon | undefined, product: ProductId, now = Date.now()): string | null {
  if (!c) return "That code is not valid. Check it and try again.";
  if (!c.active) return "That code is not active right now.";
  if (c.product !== "any" && c.product !== product)
    return "That code does not apply to this offer.";
  if (c.expiresAt && new Date(c.expiresAt).getTime() <= now)
    return "That code has expired.";
  if (c.maxUses > 0 && c.used >= c.maxUses)
    return "That code has reached its limit and can no longer be used.";
  return null;
}
export function discountedPrice(price: number, c: Coupon): number {
  const off = c.kind === "percent" ? Math.round(price * c.value / 100) : c.value;
  return Math.max(0, price - off);
}
export const findCoupon = (coupons: Coupon[], code: string) =>
  coupons.find(c => c.code.trim().toUpperCase() === code.trim().toUpperCase());

export interface OrderBump { enabled: boolean; price: number; headline: string }
export interface ReferralReward { enabled: boolean; note: string }

export type EventType = "page_view" | "signup" | "lesson_complete" | "purchase";
export interface DemoEvent {
  id: string; type: EventType; at: string;
  path?: string; product?: ProductId; lessonSlug?: string; example?: boolean;
}
export interface FunnelStep { id: string; label: string; count: number; pctOfPrev: number | null; pctOfFirst: number }
// Funnel: visitors (public page views) → signups → Lesson 1 complete →
// paid Resources → cohort. Counts are events in the selected window.
export function funnelSteps(events: DemoEvent[], rangeDays: number, now = Date.now()): FunnelStep[] {
  const from = rangeDays > 0 ? now - rangeDays * DAY : 0;
  const inRange = events.filter(e => new Date(e.at).getTime() >= from);
  const count = (fn: (e: DemoEvent) => boolean) => inRange.filter(fn).length;
  const raw: [string, string, number][] = [
    ["visitors", "Visitors (public page views)", count(e => e.type === "page_view")],
    ["signups", "Free signups", count(e => e.type === "signup")],
    ["lesson1", "Completed Lesson 1", count(e => e.type === "lesson_complete" && e.lessonSlug === "talking-head-videos")],
    ["paid", "Paid Resources + Community", count(e => e.type === "purchase" && e.product === "resources")],
    ["cohort", "Joined the cohort", count(e => e.type === "purchase" && e.product === "cohort")],
  ];
  const first = raw[0][2];
  return raw.map(([id, label, n], i) => ({
    id, label, count: n,
    pctOfPrev: i === 0 || raw[i - 1][2] === 0 ? null : Math.round(n / raw[i - 1][2] * 100),
    pctOfFirst: first === 0 ? 0 : Math.round(n / first * 100),
  }));
}

// Stable, shareable referral code from a student's email (demo mode).
// Production: generated once at signup and stored on the profile.
export function referralCodeFor(email: string): string {
  const base = (email.split("@")[0] || "student").replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 8) || "STUDENT";
  let h = 0; for (const ch of email.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${base}-${h.toString(36).toUpperCase().slice(0, 4).padStart(4, "0")}`;
}
export const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

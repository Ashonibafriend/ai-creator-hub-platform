// Shared app state shape. Demo mode fills it from localStorage seeds;
// production fills the SAME shape from Supabase (lib/prod.ts) so every
// page works unchanged in both modes.
import type { Lesson, Resource, Post, Comment, Submission } from "./seed";
import type { Onboarding } from "./features";
import type { Announcement, Coupon, CrmStudent, DemoEvent, OrderBump, ReferralReward } from "./owner";
import type { WelcomeSettings } from "./welcome";
import { PRICES, ProductId } from "./config";
import type { ThemePref, AccentId } from "./personalisation";

export interface DemoUser { id?: string; name: string; email: string; role: "student" | "admin";
  avatarUrl?: string; theme?: ThemePref; accent?: AccentId }
export interface Purchase { id: string; product: ProductId; amount: number; date: string;
  reference: string; couponCode?: string; orderBump?: boolean; email?: string; status?: string }
export interface Booking { id: string; type: "cohort" | "private"; date: string; note: string; status: string }
export interface Certificate { id: string; name: string; issuedAt: string }
export interface State {
  user: DemoUser | null;
  onboarding: Onboarding | null;
  started: string[];
  notes: Record<string, string>;
  playback: Record<string, { seconds: number; manualNote: string; updatedAt: string }>;
  lastLesson: string; lowData: boolean;
  // Parts playlist progress per lesson slug (done part ids + resume part).
  partProgress: Record<string, { done: string[]; current: string }>;
  submissions: Submission[];
  certificate: Certificate | null;
  access: Record<ProductId, boolean>;
  completed: string[];
  lessons: Lesson[]; resources: Resource[];
  // Titles/kinds only (no body) so free students see what is locked.
  resourceCatalog: { id: string; lessonSlug: string; kind: string; title: string }[];
  posts: Post[]; comments: Comment[];
  purchases: Purchase[]; bookings: Booking[];
  students: CrmStudent[];
  announcements: Announcement[];
  dismissedAnnouncements: string[];
  coupons: Coupon[];
  events: DemoEvent[];
  referralCode: string;
  referredBy: string;
  welcomeDismissedFor: string;
  settings: { prices: typeof PRICES; cohortStart: string; cohortEnd: string;
    highlevelLocationId: string; highlevelConnected: boolean;
    orderBump: OrderBump; referralReward: ReferralReward;
    welcome: WelcomeSettings };
}

// Production data layer: hydrate the shared State shape from Supabase,
// and write page changes back by diffing previous vs next state.
// Pages keep calling set(fn) exactly as in demo mode; this module turns
// those state transitions into PostgREST writes. RLS enforces who may
// read/write what — a failed write is logged and the next hydrate (page
// reload / login) re-reads the truth from the database.
import type { Rest } from "./supabase";
import type { State } from "./state";
import type { Lesson, Resource, Post, Comment, Submission } from "./seed";
import type { Announcement, Coupon, CrmStudent, DemoEvent } from "./owner";
import { PRICES } from "./config.ts";
import type { ProductId } from "./config.ts";
import { DEFAULT_WELCOME } from "./welcome.ts";
import { isTheme, isAccent } from "./personalisation.ts";

const enc = encodeURIComponent;
const eq = (col: string, v: string) => `${col}=eq.${enc(v)}`;

// ---- Row -> UI mapping (pure, unit-tested) -------------------------------
export function lessonFromRow(r: any): Lesson {
  const b = r.body || {};
  return { id: r.id, n: r.position, slug: r.slug, title: r.title,
    subtitle: r.subtitle || "", intro: b.intro || [],
    definitionTitle: b.definitionTitle || "", definition: b.definition || [],
    definitionPoints: b.definitionPoints || [], definitionClose: b.definitionClose || "",
    purposeLead: b.purposeLead || "", purpose: b.purpose || [],
    audienceLead: b.audienceLead || "", audience: b.audience || [],
    audienceClose: b.audienceClose || "", steps: b.steps || [],
    stepCount: typeof r.step_count === "number" ? r.step_count
      : (b.steps || []).length,
    parts: Array.isArray(b.parts) ? b.parts : undefined,
    published: r.published !== false,
    publishAt: typeof b.publishAt === "string" ? b.publishAt : undefined,
    image: r.image_url || `/images/lessons/hero-${r.position}.jpg`,
    videoProvider: r.video_provider || "youtube", videoId: r.video_id || "" };
}
export function resourceFromRow(r: any, slugById: Map<string, string>): Resource {
  return { id: r.id, lessonSlug: slugById.get(r.lesson_id) || "", kind: r.kind,
    title: r.title, body: r.body || "" };
}
export function postFromRow(r: any, likes: string[]): Post {
  return { id: r.id, authorId: r.author_id, author: r.author_name || "Student",
    authorAvatar: r.author_avatar || undefined,
    title: r.title, body: r.body, category: r.category || "General",
    likes, createdAt: r.created_at, hidden: !!r.hidden };
}
export function commentFromRow(r: any): Comment {
  return { id: r.id, postId: r.post_id, authorId: r.author_id,
    author: r.author_name || "Student", authorAvatar: r.author_avatar || undefined,
    body: r.body, createdAt: r.created_at };
}
export function submissionFromRow(r: any, slugById: Map<string, string>): Submission {
  return { id: r.id, userId: r.user_id, lessonSlug: slugById.get(r.lesson_id) || "",
    studentName: r.student_name || "Student", email: r.student_email || "",
    url: r.url, note: r.note || "", status: r.status, feedback: r.feedback || "",
    featured: !!r.featured, createdAt: r.created_at, reviewedAt: r.reviewed_at || undefined };
}
export function announcementFromRow(r: any): Announcement {
  return { id: r.id, title: r.title, body: r.body, segment: r.segment,
    active: !!r.active, expiresAt: r.expires_at ? String(r.expires_at).slice(0, 10) : "",
    createdAt: r.created_at };
}
export function couponFromRow(r: any, used: number): Coupon {
  return { id: r.id, code: r.code, kind: r.kind, value: r.value, product: r.product,
    expiresAt: r.expires_at ? String(r.expires_at).slice(0, 10) : "",
    maxUses: r.max_uses || 0, used, active: !!r.active };
}
export function eventFromRow(r: any): DemoEvent {
  return { id: r.id, type: r.type, at: r.created_at, path: r.path || undefined,
    product: r.product || undefined, lessonSlug: r.lesson_slug || undefined };
}

// ---- Hydrate --------------------------------------------------------------
export interface Identity { id: string; email: string; name?: string; avatarUrl?: string }
const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try { return await p; } catch (e) { console.warn("hydrate", e); return fallback; }
};

export async function hydrate(rest: Rest, base: State,
  me: Identity | null): Promise<State> {
  const s: State = { ...base, user: null, onboarding: null, started: [], notes: {},
    playback: {}, lastLesson: "", partProgress: {}, submissions: [], certificate: null,
    access: { resources: false, cohort: false, private: false }, completed: [],
    lessons: [], resources: [], resourceCatalog: [], posts: [], comments: [], purchases: [], bookings: [],
    students: [], announcements: [], dismissedAnnouncements: [], coupons: [],
    events: [], referralCode: "", referredBy: "", welcomeDismissedFor: "",
    settings: { ...base.settings,
      orderBump: { enabled: false, price: 0, headline: "" }, // never live until Sam sets it
      referralReward: { enabled: false, note: "" } } };

  // Free-course gate (Sam, 2026-12-26): a signed-in student gets the
  // full lessons; a visitor gets catalog metadata ONLY (title, art,
  // step count) — never the written body or video id. Prefer the
  // lesson_catalog view (supabase/gate-free-course.sql); until Sam runs
  // it, fall back to safe columns on lessons itself, which still keeps
  // body/video out of the visitor's network response. Resource titles
  // are likewise student-only now.
  const visitorLessons = async (): Promise<any[]> => {
    const catalog = await safe(rest.select("lesson_catalog",
      "select=id,position,slug,title,subtitle,image_url,step_count&order=position.asc"), []);
    if (catalog.length) return catalog;
    return safe(rest.select("lessons",
      "select=id,position,slug,title,subtitle,image_url&order=position.asc"), []);
  };
  const [lessonRows, settingRows, catalogRows] = await Promise.all([
    me ? safe(rest.select("lessons", "select=*&order=position.asc"), [])
       : visitorLessons(),
    safe(rest.select("settings", "select=key,value"), []),
    // Titles-only view (supabase/lesson-area.sql); [] until Sam runs it.
    me ? safe(rest.select("resource_catalog", "select=id,lesson_id,kind,title&order=created_at.asc"), [])
       : Promise.resolve([]),
  ]);
  s.lessons = lessonRows.map(lessonFromRow);
  const slugById = new Map(lessonRows.map((r: any) => [r.id, r.slug]));
  s.resourceCatalog = catalogRows.map((r: any) => ({ id: r.id,
    lessonSlug: slugById.get(r.lesson_id) || "", kind: r.kind, title: r.title }));
  const idBySlug = new Map(lessonRows.map((r: any) => [r.slug, r.id]));
  (s as any)._lessonIds = Object.fromEntries(idBySlug);
  for (const row of settingRows) {
    if (row.key === "prices") s.settings.prices = { ...PRICES, ...row.value };
    if (row.key === "order_bump") s.settings.orderBump = row.value;
    if (row.key === "referral_reward") s.settings.referralReward = row.value;
    if (row.key === "welcome") s.settings.welcome = { ...DEFAULT_WELCOME, ...row.value };
    if (row.key === "cohort_dates") {
      s.settings.cohortStart = row.value?.start || "";
      s.settings.cohortEnd = row.value?.end || "";
    }
  }
  if (!me) return s;

  const profileRows = await safe(rest.select("profiles", `${eq("id", me.id)}&select=*`), []);
  const profile = profileRows[0];
  if (!profile) return s; // trigger should have created it; treat as logged out
  const isAdmin = profile.role === "admin";
  // First Google login: adopt the Google name/photo when the profile
  // has none yet (never overwrite a photo/name the student chose).
  const adoptedName = !profile.name && me.name ? me.name : "";
  const adoptedAvatar = !profile.avatar_url && me.avatarUrl ? me.avatarUrl : "";
  if (adoptedName || adoptedAvatar) {
    const patch: any = {};
    if (adoptedName) patch.name = adoptedName;
    if (adoptedAvatar) patch.avatar_url = adoptedAvatar;
    rest.update("profiles", eq("id", me.id), patch).catch(() => {});
  }
  s.user = { id: me.id,
    name: profile.name || adoptedName || me.email.split("@")[0],
    email: profile.email || me.email, role: isAdmin ? "admin" : "student",
    avatarUrl: profile.avatar_url || adoptedAvatar || undefined,
    theme: isTheme(profile.theme) ? profile.theme : undefined,
    accent: isAccent(profile.accent) ? profile.accent : undefined };
  s.onboarding = profile.onboarding_completed_at || profile.onboarding_skipped
      || profile.goal || profile.level
    ? { goal: profile.goal || "", level: profile.level || "",
        weeklyTime: profile.weekly_time || "",
        done: !!profile.onboarding_completed_at,
        skipped: !!profile.onboarding_skipped && !profile.onboarding_completed_at }
    : null;
  s.referralCode = profile.referral_code || "";
  s.referredBy = profile.referred_by || "";
  s.welcomeDismissedFor = profile.welcome_dismissed_for || "";
  s.started = profile.started_lessons || [];
  s.lastLesson = profile.last_lesson || "";
  s.lowData = !!profile.low_data;
  // Parts progress (supabase/lesson-parts.sql); absent until Sam runs it.
  s.partProgress = (profile.part_progress && typeof profile.part_progress === "object")
    ? profile.part_progress : {};

  const [grants, progress, notes, playback, resources, posts, comments, likes,
    submissions, announcements, dismissals, bookings, payments, certs] =
    await Promise.all([
      safe(rest.select("access_grants", "select=user_id,product"), []),
      safe(rest.select("lesson_progress", "select=user_id,lesson_id"), []),
      safe(rest.select("lesson_notes", `${eq("user_id", me.id)}&select=*`), []),
      safe(rest.select("lesson_playback", `${eq("user_id", me.id)}&select=*`), []),
      safe(rest.select("resources", "select=*&order=created_at.asc"), []),
      safe(rest.select("community_posts", "select=*&order=created_at.desc"), []),
      safe(rest.select("community_comments", "select=*&order=created_at.asc"), []),
      safe(rest.select("community_likes", "select=post_id,user_id"), []),
      safe(rest.select("submissions", "select=*&order=created_at.desc"), []),
      safe(rest.select("announcements", "select=*&order=created_at.desc"), []),
      safe(rest.select("announcement_dismissals", `${eq("user_id", me.id)}&select=announcement_id`), []),
      safe(rest.select("bookings", "select=*&order=created_at.desc"), []),
      safe(rest.select("payments", "select=*&order=created_at.desc"), []),
      safe(rest.select("certificates", `${eq("user_id", me.id)}&select=*`), []),
    ]);

  for (const g of grants) if (g.user_id === me.id) s.access[g.product as ProductId] = true;
  if (isAdmin) s.access = { resources: true, cohort: true, private: true };
  s.completed = progress.filter((p: any) => p.user_id === me.id)
    .map((p: any) => slugById.get(p.lesson_id)).filter(Boolean);
  for (const n of notes) { const slug = slugById.get(n.lesson_id); if (slug) s.notes[slug] = n.body; }
  for (const p of playback) { const slug = slugById.get(p.lesson_id);
    if (slug) s.playback[slug] = { seconds: p.seconds || 0,
      manualNote: p.manual_note || "", updatedAt: p.updated_at }; }
  s.resources = resources.map((r: any) => resourceFromRow(r, slugById));
  const likesByPost = new Map<string, string[]>();
  for (const l of likes) likesByPost.set(l.post_id,
    [...(likesByPost.get(l.post_id) || []), l.user_id]);
  s.posts = posts.map((r: any) => postFromRow(r, likesByPost.get(r.id) || []));
  s.comments = comments.map(commentFromRow);
  s.submissions = submissions.map((r: any) => submissionFromRow(r, slugById));
  s.announcements = announcements.map(announcementFromRow);
  s.dismissedAnnouncements = dismissals.map((d: any) => d.announcement_id);
  s.bookings = bookings.filter((b: any) => isAdmin || b.user_id === me.id)
    .map((b: any) => ({ id: b.id, type: b.type, date: b.requested_at,
      note: b.note || "", status: b.status }));
  s.purchases = payments
    .filter((p: any) => p.status === "success" && (isAdmin || p.user_id === me.id))
    .map((p: any) => ({ id: p.id, product: p.product, amount: Math.round(p.amount_kobo / 100),
      date: p.created_at, reference: p.reference, couponCode: p.coupon_code || undefined,
      email: p.email, status: p.status }));
  if (certs[0]) s.certificate = { id: certs[0].id, name: certs[0].name,
    issuedAt: certs[0].issued_at };

  if (isAdmin) {
    const [profiles, coupons, redemptions, events] = await Promise.all([
      safe(rest.select("profiles", "select=*&order=created_at.asc"), []),
      safe(rest.select("coupons", "select=*&order=created_at.desc"), []),
      safe(rest.select("coupon_redemptions", "select=coupon_id"), []),
      safe(rest.select("events", "select=*&order=created_at.desc&limit=5000"), []),
    ]);
    const usedBy = new Map<string, number>();
    for (const r of redemptions) usedBy.set(r.coupon_id, (usedBy.get(r.coupon_id) || 0) + 1);
    s.coupons = coupons.map((r: any) => couponFromRow(r, usedBy.get(r.id) || 0));
    s.events = events.map(eventFromRow);
    s.students = profiles.filter((p: any) => p.role !== "admin").map((p: any): CrmStudent => ({
      id: p.id, name: p.name || p.email, email: p.email,
      products: grants.filter((g: any) => g.user_id === p.id).map((g: any) => g.product),
      progress: progress.filter((x: any) => x.user_id === p.id).length,
      goal: p.goal || "", level: p.level || "",
      joined: String(p.created_at).slice(0, 10),
      lastActive: String(p.last_active_at || p.created_at).slice(0, 10),
      referralCode: p.referral_code || "", referredBy: p.referred_by || "",
      purchases: payments.filter((x: any) => x.user_id === p.id && x.status === "success")
        .map((x: any) => ({ product: x.product, amount: Math.round(x.amount_kobo / 100),
          date: String(x.created_at).slice(0, 10), couponCode: x.coupon_code || undefined })),
    }));
  }
  // Last-active stamp for the CRM (fire and forget).
  rest.update("profiles", eq("id", me.id),
    { last_active_at: new Date().toISOString() }).catch(() => {});
  return s;
}

// Insert with an author_avatar snapshot; if that column does not exist
// yet (personalisation.sql not run), retry without it so community
// posting never breaks.
async function insertWithAvatar(rest: Rest, table: string, row: any,
    avatarUrl?: string): Promise<any> {
  if (!avatarUrl || avatarUrl.startsWith("data:"))
    return rest.insert(table, row);
  try { return await rest.insert(table, { ...row, author_avatar: avatarUrl }); }
  catch { return rest.insert(table, row); }
}

// ---- Diff sync --------------------------------------------------------------
const byId = <T extends { id: string }>(xs: T[]) => new Map(xs.map(x => [x.id, x]));
const changed = (a: any, b: any, keys: string[]) =>
  keys.some(k => JSON.stringify(a?.[k]) !== JSON.stringify(b?.[k]));

export async function syncDiff(rest: Rest, prev: State, next: State): Promise<void> {
  const me = next.user?.id || prev.user?.id;
  const lessonIds: Record<string, string> = { ...((prev as any)._lessonIds || {}),
    ...((next as any)._lessonIds || {}) };
  for (const l of [...prev.lessons, ...next.lessons]) if (l.id) lessonIds[l.slug] = l.id;
  const jobs: Promise<any>[] = [];
  const job = (p: Promise<any>) => jobs.push(p.catch(e => console.warn("sync", e)));

  // Profile / onboarding / prefs / welcome dismissal
  if (me && next.user && changed(prev, next,
      ["onboarding", "welcomeDismissedFor", "started", "lastLesson", "lowData"])
      || (me && next.user && prev.user?.name !== next.user.name)) {
    job(rest.update("profiles", eq("id", me), {
      name: next.user!.name,
      goal: next.onboarding?.goal || "", level: next.onboarding?.level || "",
      weekly_time: next.onboarding?.weeklyTime || "",
      onboarding_completed_at: next.onboarding?.done
        ? new Date().toISOString() : null,
      onboarding_skipped: !!next.onboarding?.skipped,
      welcome_dismissed_for: next.welcomeDismissedFor,
      started_lessons: next.started, last_lesson: next.lastLesson,
      low_data: next.lowData, last_active_at: new Date().toISOString(),
    }));
  }
  // Personalisation (avatar/theme/accent) in its OWN update: before
  // supabase/personalisation.sql runs these columns do not exist, and
  // that failure must not take the main profile sync down with it.
  if (me && next.user && (prev.user?.avatarUrl !== next.user.avatarUrl
      || prev.user?.theme !== next.user.theme
      || prev.user?.accent !== next.user.accent)) {
    job(rest.update("profiles", eq("id", me), {
      avatar_url: next.user.avatarUrl || null,
      theme: next.user.theme || "system",
      accent: next.user.accent || "brown",
    }));
  }
  // Parts progress in its OWN update: before lesson-parts.sql runs the
  // column does not exist; that failure must not break other sync.
  if (me && next.user && JSON.stringify(prev.partProgress) !== JSON.stringify(next.partProgress))
    job(rest.update("profiles", eq("id", me), { part_progress: next.partProgress }));
  // Progress
  if (me) {
    for (const slug of next.completed) if (!prev.completed.includes(slug) && lessonIds[slug])
      job(rest.upsert("lesson_progress",
        { user_id: me, lesson_id: lessonIds[slug] }, "user_id,lesson_id"));
    for (const slug of prev.completed) if (!next.completed.includes(slug) && lessonIds[slug])
      job(rest.remove("lesson_progress",
        `${eq("user_id", me)}&${eq("lesson_id", lessonIds[slug])}`));
    // Notes + playback
    for (const [slug, body] of Object.entries(next.notes))
      if (prev.notes[slug] !== body && lessonIds[slug])
        job(rest.upsert("lesson_notes",
          { user_id: me, lesson_id: lessonIds[slug], body }, "user_id,lesson_id"));
    for (const [slug, pb] of Object.entries(next.playback))
      if (JSON.stringify(prev.playback[slug]) !== JSON.stringify(pb) && lessonIds[slug])
        job(rest.upsert("lesson_playback",
          { user_id: me, lesson_id: lessonIds[slug], seconds: pb.seconds,
            manual_note: pb.manualNote }, "user_id,lesson_id"));
    // Certificate (RLS only allows it at full completion)
    if (next.certificate && !prev.certificate)
      job(rest.upsert("certificates",
        { id: next.certificate.id, user_id: me, name: next.certificate.name }, "user_id"));
    // Announcement dismissals
    for (const id of next.dismissedAnnouncements)
      if (!prev.dismissedAnnouncements.includes(id))
        job(rest.upsert("announcement_dismissals",
          { announcement_id: id, user_id: me }, "announcement_id,user_id"));
    for (const id of prev.dismissedAnnouncements)
      if (!next.dismissedAnnouncements.includes(id))
        job(rest.remove("announcement_dismissals",
          `${eq("announcement_id", id)}&${eq("user_id", me)}`));
    // Bookings (new requests)
    const prevBookings = byId(prev.bookings);
    for (const b of next.bookings) if (!prevBookings.has(b.id))
      job(rest.insert("bookings", { id: b.id, user_id: me, type: b.type,
        requested_at: new Date(b.date).toISOString(), note: b.note, status: b.status }));
  }
  // Community posts / comments / likes
  const prevPosts = byId(prev.posts), nextPosts = byId(next.posts);
  for (const p of next.posts) {
    const old = prevPosts.get(p.id);
    if (!old && me) job(insertWithAvatar(rest, "community_posts", { id: p.id, author_id: me,
      author_name: next.user?.name || p.author, category: p.category,
      title: p.title, body: p.body, hidden: !!p.hidden },
      next.user?.avatarUrl || p.authorAvatar));
    else if (old && changed(old, p, ["hidden", "title", "body", "category"]))
      job(rest.update("community_posts", eq("id", p.id),
        { hidden: !!p.hidden, title: p.title, body: p.body, category: p.category }));
    if (me) {
      const wasLiked = old?.likes.includes(me), isLiked = p.likes.includes(me);
      if (isLiked && !wasLiked) job(rest.upsert("community_likes",
        { post_id: p.id, user_id: me }, "post_id,user_id"));
      if (!isLiked && wasLiked) job(rest.remove("community_likes",
        `${eq("post_id", p.id)}&${eq("user_id", me)}`));
    }
  }
  const prevComments = byId(prev.comments);
  for (const c of next.comments) if (!prevComments.has(c.id) && me)
    job(rest.insert("community_comments", { id: c.id, post_id: c.postId,
      author_id: me, author_name: next.user?.name || c.author, body: c.body }));
  // Submissions (insert own; admin feedback/feature updates)
  const prevSubs = byId(prev.submissions);
  for (const sub of next.submissions) {
    const old = prevSubs.get(sub.id);
    if (!old && me && lessonIds[sub.lessonSlug])
      job(rest.insert("submissions", { id: sub.id, user_id: me,
        lesson_id: lessonIds[sub.lessonSlug], url: sub.url, note: sub.note,
        student_name: next.user?.name || sub.studentName,
        student_email: next.user?.email || sub.email }));
    else if (old && changed(old, sub, ["feedback", "status", "featured"]))
      job(rest.update("submissions", eq("id", sub.id),
        { feedback: sub.feedback, status: sub.status, featured: sub.featured,
          reviewed_at: sub.status === "reviewed" ? new Date().toISOString() : null }));
  }
  // Admin: create lessons, edit video/host/details, publish toggle,
  // delete drafts. lessons.published + RLS keep drafts student-hidden.
  const prevLessons = new Map(prev.lessons.map(l => [l.slug, l]));
  const nextSlugs = new Set(next.lessons.map(l => l.slug));
  const lessonBody = (l: Lesson) => ({ intro: l.intro,
    definitionTitle: l.definitionTitle, definition: l.definition,
    definitionPoints: l.definitionPoints, definitionClose: l.definitionClose,
    purposeLead: l.purposeLead, purpose: l.purpose,
    audienceLead: l.audienceLead, audience: l.audience,
    audienceClose: l.audienceClose, steps: l.steps, parts: l.parts || [],
    publishAt: l.publishAt || null });
  for (const l of next.lessons) {
    const old = prevLessons.get(l.slug);
    if (!old) job(rest.insert("lessons", { ...(l.id ? { id: l.id } : {}),
      slug: l.slug, position: l.n, title: l.title, subtitle: l.subtitle,
      body: lessonBody(l), video_provider: l.videoProvider,
      video_id: l.videoId, image_url: l.image,
      published: l.published !== false }));
    else if (changed(old, l, ["videoProvider", "videoId", "title", "subtitle",
        "parts", "published", "publishAt", "image", "n", "intro"]))
      job(rest.update("lessons", eq("slug", l.slug),
        { video_provider: l.videoProvider, video_id: l.videoId,
          title: l.title, subtitle: l.subtitle, position: l.n,
          image_url: l.image, published: l.published !== false,
          updated_at: new Date().toISOString(), body: lessonBody(l) }));
  }
  // Only drafts are deletable from Admin; never delete a published
  // lesson through a state diff.
  for (const l of prev.lessons)
    if (!nextSlugs.has(l.slug) && l.published === false)
      job(rest.remove("lessons", eq("slug", l.slug)));
  const prevRes = byId(prev.resources), nextRes = byId(next.resources);
  for (const r of next.resources) {
    const old = prevRes.get(r.id);
    if (!old) job(rest.insert("resources", { id: r.id,
      lesson_id: lessonIds[r.lessonSlug] || null, kind: r.kind,
      title: r.title, body: r.body }));
    else if (changed(old, r, ["title", "body", "kind", "lessonSlug"]))
      job(rest.update("resources", eq("id", r.id), { title: r.title, body: r.body,
        kind: r.kind, lesson_id: lessonIds[r.lessonSlug] || null }));
  }
  for (const r of prev.resources) if (!nextRes.has(r.id))
    job(rest.remove("resources", eq("id", r.id)));
  // Admin: announcements, coupons
  const prevAnn = byId(prev.announcements), nextAnn = byId(next.announcements);
  for (const a of next.announcements) {
    const row = { title: a.title, body: a.body, segment: a.segment, active: a.active,
      expires_at: a.expiresAt || null, updated_at: new Date().toISOString() };
    const old = prevAnn.get(a.id);
    if (!old) job(rest.insert("announcements", { id: a.id, ...row }));
    else if (changed(old, a, ["title", "body", "segment", "active", "expiresAt"]))
      job(rest.update("announcements", eq("id", a.id), row));
  }
  const prevCoupons = byId(prev.coupons);
  for (const c of next.coupons) {
    const row = { code: c.code, kind: c.kind, value: c.value, product: c.product,
      expires_at: c.expiresAt || null, max_uses: c.maxUses, active: c.active };
    const old = prevCoupons.get(c.id);
    if (!old) job(rest.insert("coupons", { id: c.id, ...row }));
    else if (changed(old, c, ["code", "kind", "value", "product", "expiresAt", "maxUses", "active"]))
      job(rest.update("coupons", eq("id", c.id), row));
  }
  // Admin CRM grant/revoke
  const prevStudents = byId(prev.students);
  for (const st of next.students) {
    const old = prevStudents.get(st.id); if (!old) continue;
    for (const p of st.products) if (!old.products.includes(p))
      job(rest.upsert("access_grants", { user_id: st.id, product: p }, "user_id,product"));
    for (const p of old.products) if (!st.products.includes(p))
      job(rest.remove("access_grants", `${eq("user_id", st.id)}&${eq("product", p)}`));
  }
  // Settings (admin writes; RLS blocks students)
  const ps = prev.settings, ns = next.settings;
  const setting = (key: string, value: any) =>
    job(rest.upsert("settings", { key, value, updated_at: new Date().toISOString() }, "key"));
  if (JSON.stringify(ps.prices) !== JSON.stringify(ns.prices)) setting("prices", ns.prices);
  if (JSON.stringify(ps.orderBump) !== JSON.stringify(ns.orderBump)) setting("order_bump", ns.orderBump);
  if (JSON.stringify(ps.referralReward) !== JSON.stringify(ns.referralReward)) setting("referral_reward", ns.referralReward);
  if (JSON.stringify(ps.welcome) !== JSON.stringify(ns.welcome)) setting("welcome", ns.welcome);
  if (ps.cohortStart !== ns.cohortStart || ps.cohortEnd !== ns.cohortEnd)
    setting("cohort_dates", { start: ns.cohortStart, end: ns.cohortEnd });
  // Funnel events (purchase events are server-side only)
  const prevEvents = byId(prev.events);
  for (const e of next.events) {
    if (prevEvents.has(e.id) || e.type === "purchase") continue;
    if (e.type !== "page_view" && !me) continue;
    job(rest.insert("events", { type: e.type, path: e.path || "",
      product: e.product || "", lesson_slug: e.lessonSlug || "",
      user_id: me || null }));
  }
  await Promise.all(jobs);
}

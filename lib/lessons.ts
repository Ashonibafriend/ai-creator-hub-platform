// Lesson visibility / creation helpers (Admin create-lesson).
// Production already has lessons.published + RLS: students/visitors only
// ever receive published rows; admin receives drafts too. These helpers
// keep demo mode and every student-facing list consistent with that.
import type { Lesson } from "./seed";

// Scheduled lessons store published=false + publishAt (ISO UTC).
// Live = published flag on, OR schedule time reached (the flip to
// published=true happens via pg_cron / publish-due API; this keeps
// every list correct the moment the time passes).
export const isScheduled = (l: Lesson, now = Date.now()) =>
  l.published === false && !!l.publishAt && Date.parse(l.publishAt) > now;
export const isPublished = (l: Lesson, now = Date.now()) =>
  l.published !== false ||
  (!!l.publishAt && Date.parse(l.publishAt) <= now);
// Africa/Lagos is UTC+1 year-round (no DST): picker wall-time <-> ISO.
export const lagosLocalToISO = (local: string) =>
  local ? new Date(`${local}:00+01:00`).toISOString() : "";
export const isoToLagosLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + 3600000);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 16);
};
export const formatWAT = (iso?: string) => !iso ? "" :
  new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos",
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso)) + " WAT";
export const publishedLessons = (lessons: Lesson[]) =>
  [...lessons].filter(l => isPublished(l)).sort((a, b) => a.n - b.n);
export const sortedLessons = (lessons: Lesson[]) =>
  [...lessons].sort((a, b) => a.n - b.n);

export function slugify(title: string): string {
  const base = title.toLowerCase().normalize("NFKD")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  return base || "new-lesson";
}
export function uniqueSlug(title: string, lessons: Lesson[]): string {
  const taken = new Set(lessons.map(l => l.slug));
  const base = slugify(title);
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}
export const nextPosition = (lessons: Lesson[]) =>
  lessons.reduce((m, l) => Math.max(m, l.n || 0), 0) + 1;

export interface NewLessonInput { title: string; subtitle?: string;
  description?: string; image?: string; position?: number;
  published?: boolean; publishAt?: string; id?: string }
export function blankLesson(input: NewLessonInput, lessons: Lesson[]): Lesson {
  const title = input.title.trim();
  const slug = uniqueSlug(title, lessons);
  const wanted = Math.floor(input.position || 0);
  const taken = new Set(lessons.map(l => l.n));
  const n = wanted > 0 && !taken.has(wanted) ? wanted : nextPosition(lessons);
  const description = (input.description || "").trim();
  const partTitles = ["Theory", "Stage 1", "Stage 2", "Stage 3",
    "Stage 4", "Stage 5", "Stage 6"];
  return { id: input.id, n, slug, title,
    subtitle: (input.subtitle || "").trim(),
    intro: description ? [description] : [],
    definitionTitle: "What it is", definition: [], definitionPoints: [],
    definitionClose: "", purposeLead: "", purpose: [], audienceLead: "",
    audience: [], audienceClose: "", steps: [], stepCount: 0,
    parts: partTitles.map((t, i) => ({ id: `${slug}-part-${i + 1}`,
      title: t, videoProvider: "youtube" as const, videoId: "", duration: "" })),
    image: (input.image || "").trim() || "/images/lessons/hero-1.jpg",
    videoProvider: "youtube", videoId: "",
    published: input.published === true && !input.publishAt,
    publishAt: input.publishAt || undefined };
}
// Certificate: earned when every currently-published lesson is done.
// An already-issued certificate stays earned if Sam publishes another
// lesson later (the new lesson simply becomes progress to complete).
export function certificateState(lessons: Lesson[], completed: string[],
    hasCertificate: boolean) {
  const pub = publishedLessons(lessons);
  const done = pub.filter(l => completed.includes(l.slug)).length;
  const allDone = pub.length > 0 && done >= pub.length;
  return { total: pub.length, done, allDone,
    earned: allDone || hasCertificate };
}

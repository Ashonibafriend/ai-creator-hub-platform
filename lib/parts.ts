// Lesson parts playlist (Sam, 2026-12-31): each lesson is 7-10 short
// part videos (Theory + stages). Parts Sam edits in Admin are stored on
// the lesson (lessons.body.parts in production); until he edits, parts
// are derived from the known lesson structure so the playlist works
// with zero setup. An existing single lesson video plays as Part 1.
import type { Lesson, LessonPart } from "./seed";

const KNOWN: Record<string, string[]> = {
  "talking-head-videos": ["Theory — What a talking head video is",
    "Stage 1 — Write the script", "Stage 2 — Character",
    "Stage 3 — Location / scene", "Stage 4 — Generate",
    "Stage 5 — Download", "Stage 6 — Edit"],
  "ugc-videos": ["Theory — What UGC is",
    "Stage 1 — Write the script", "Stage 2 — Character",
    "Stage 3 — Scene + B-roll", "Stage 4 — Generate",
    "Stage 5 — Download", "Stage 6 — Edit"],
};

export function defaultPartTitles(lesson: Lesson): string[] {
  if (KNOWN[lesson.slug]) return KNOWN[lesson.slug];
  const steps = (lesson.steps || []).map(s => s[0]).filter(Boolean);
  if (steps.length) return ["Theory", ...steps];
  // Visitor catalog carries step_count only (no written body).
  const n = lesson.stepCount || 0;
  return ["Theory", ...Array.from({ length: n }, (_, i) => `Stage ${i + 1}`)];
}

export function lessonParts(lesson: Lesson): LessonPart[] {
  const stored = (lesson.parts || []).filter(p => p && p.title);
  const parts: LessonPart[] = stored.length ? stored.map((p, i) => ({
      id: p.id || `${lesson.slug}-part-${i + 1}`, title: p.title,
      videoProvider: p.videoProvider || "youtube", videoId: p.videoId || "",
      duration: p.duration || "" }))
    : defaultPartTitles(lesson).map((title, i) => ({
      id: `${lesson.slug}-part-${i + 1}`, title,
      videoProvider: lesson.videoProvider, videoId: "", duration: "" }));
  // Existing single lesson video = Part 1 fallback (never overrides a
  // part video Sam set explicitly).
  if (parts.length && !parts[0].videoId && lesson.videoId)
    parts[0] = { ...parts[0], videoProvider: lesson.videoProvider,
      videoId: lesson.videoId };
  return parts;
}

export interface PartProgress { done: string[]; current: string }
export const emptyPartProgress = (): PartProgress => ({ done: [], current: "" });

export function resumePartId(parts: LessonPart[], prog?: PartProgress): string {
  if (!parts.length) return "";
  if (prog?.current && parts.some(p => p.id === prog.current)) return prog.current;
  const firstUndone = parts.find(p => !(prog?.done || []).includes(p.id));
  return (firstUndone || parts[0]).id;
}

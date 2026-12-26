// Free-course gate helpers (Sam, 2026-12-26): visitors see the
// curriculum, but lesson content needs a free account. After signup /
// login / onboarding the student returns to the lesson they tapped.
// `next` is user-supplied, so only same-site paths are ever honoured.
export function safeNext(value: string | null | undefined): string {
  if (!value) return "";
  let v = value.trim();
  try { v = decodeURIComponent(v); } catch { return ""; }
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") ||
      /[\u0000-\u001f]/.test(v)) return "";
  // Auth pages as a destination would loop; send those to the dashboard.
  if (/^\/(login|signup|forgot-password|reset-password|onboarding)(\?|#|$)/.test(v))
    return "";
  return v;
}
export const withNext = (path: string, next: string) =>
  safeNext(next) ? `${path}?next=${encodeURIComponent(safeNext(next))}` : path;
export const signupHref = (next = "") => withNext("/signup", next);
export const loginHref = (next = "") => withNext("/login", next);
export const lessonPath = (slug: string) => `/learn/${slug}`;
// Where a lesson CTA points: straight in when signed in, otherwise the
// free-account gate with a return ticket to this exact lesson.
export const lessonCtaHref = (slug: string, signedIn: boolean) =>
  signedIn ? lessonPath(slug) : signupHref(lessonPath(slug));

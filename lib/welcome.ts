// Welcome message at the top of the student dashboard (Sam, 2026-12-20):
// text always, video only if Sam adds one. Editable in Admin → Settings.
// Production: stored as the 'welcome' row in public.settings (students
// read, admin writes — see supabase/schema.sql); each student's dismissal
// is stored on their profile as welcome_dismissed_for.
import type { VideoProvider } from "./video";

export interface WelcomeSettings {
  enabled: boolean;
  heading: string;
  body: string;              // paragraphs separated by a blank line;
                             // {name} and {price} are filled in per student
  videoProvider: VideoProvider;
  videoId: string;           // link or ID; empty = text only
  draft: boolean;            // true until Sam edits the seeded draft text
  updatedAt: string;         // version stamp: editing re-shows the message
                             // to students who dismissed the previous one
}

// DRAFT welcome text in Sam's voice — labelled as a draft in Admin →
// Settings for Sam to edit. No income claims.
export const DEFAULT_WELCOME: WelcomeSettings = {
  enabled: true,
  heading: "Welcome to AI Creator Hub",
  body: [
    "I am Sam, and I am glad you are here. In this course I will show you, step by step, how to create videos with AI — the same way I create mine.",
    "There are 9 lessons, one for each type of video: talking head, UGC, product demonstration and comedy skits, cinematic adverts, short drama, 3D cartoons, voice-over YouTube videos, videos with music for adverts, and animation. Every lesson is free, and you can watch them in any order — start with the type of video you want to make first, or follow the path on your dashboard below.",
    "When you are ready to go faster, unlock Resources + Community for {price}: you get my copy-and-paste prompt packs and step-by-step guides for every lesson, assignments with my feedback on your videos, and a community of students posting their results and helping each other.",
    "For now, start with your first lesson below. Create something today — that is how this works.",
  ].join("\n\n"),
  videoProvider: "youtube",
  videoId: "",
  draft: true,
  updatedAt: "draft-2026-12-20",
};

export const welcomeHasContent = (w: WelcomeSettings) =>
  w.enabled && (w.heading.trim() !== "" || w.body.trim() !== "" || w.videoId.trim() !== "");

// Expanded for new students; once dismissed it collapses to a slim bar
// (reopenable anytime) until Sam edits the message, which re-shows it.
export const welcomeExpanded = (w: WelcomeSettings, dismissedFor: string) =>
  welcomeHasContent(w) && dismissedFor !== w.updatedAt;

export function welcomeParagraphs(body: string, name: string, price: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map(p => p.replaceAll("{name}", name).replaceAll("{price}", price).trim())
    .filter(Boolean);
}

// Click-to-play facade: the embed is only loaded after the student taps,
// so no video data is used before then (low-data friendly). Once tapped,
// ask the player to start straight away where the host supports it.
export function autoplaySrc(provider: VideoProvider, src: string): string {
  const param = provider === "wistia" ? "autoPlay=true"
    : provider === "mux" ? "autoplay=true"
    : "autoplay=1";
  return src + (src.includes("?") ? "&" : "?") + param;
}

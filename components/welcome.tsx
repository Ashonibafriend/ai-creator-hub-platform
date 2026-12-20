"use client";
// Welcome message — top of the student dashboard, above progress and
// announcements. Text always; video only if Sam added one in
// Admin → Settings, behind a click-to-play poster so no data is used
// until the student taps (low-data friendly). Dismissing collapses it
// to a slim bar that can be reopened anytime; editing the message in
// admin re-shows it (version stamp in lib/welcome.ts).
import { useEffect, useState } from "react";
import { useStore } from "./store";
import { naira } from "@/lib/config";
import { buildEmbed } from "@/lib/video";
import { autoplaySrc, welcomeExpanded, welcomeHasContent,
  welcomeParagraphs, type WelcomeSettings } from "@/lib/welcome";
import { IconChevronRight, IconPlay, IconX } from "./icons";

export function WelcomeMessageView({ welcome, firstName, price, onDismiss }: {
  welcome: WelcomeSettings; firstName: string; price: string;
  onDismiss?: () => void;
}) {
  const [videoLoaded, setVideoLoaded] = useState(false);
  // A new video link means a fresh poster, never a stale loaded player.
  useEffect(() => { setVideoLoaded(false); }, [welcome.videoProvider, welcome.videoId]);
  const embed = buildEmbed(welcome.videoProvider, welcome.videoId);
  const paragraphs = welcomeParagraphs(welcome.body, firstName, price);
  return <div className="welcome-card">
    <div className="welcome-head">
      <div className="grow">
        <p className="welcome-greeting">
          Welcome, {firstName} — a message from Sam</p>
        {welcome.heading.trim() && <h2>{welcome.heading
          .replaceAll("{name}", firstName).replaceAll("{price}", price)}</h2>}
      </div>
      {onDismiss && <button className="icon-btn" aria-label="Collapse welcome message"
        onClick={onDismiss}><IconX size={18} /></button>}
    </div>
    {paragraphs.map((p, i) => <p key={i} className={i === 0 ? "lead" : undefined}>{p}</p>)}
    {embed && (videoLoaded
      ? <div className="player welcome-player" style={{ padding: 0 }}>
          {embed.kind === "iframe"
            ? <iframe src={autoplaySrc(welcome.videoProvider, embed.src)}
                title="Welcome video from Sam"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen />
            : <video src={embed.src} controls playsInline autoPlay />}
        </div>
      : <button type="button" className="welcome-poster"
          aria-label="Play welcome video from Sam"
          onClick={() => setVideoLoaded(true)}>
          <span className="welcome-play" aria-hidden="true"><IconPlay size={34} /></span>
          <span className="welcome-poster-title">Watch Sam&apos;s welcome video</span>
          <span className="welcome-poster-note">
            The video loads only when you tap — no data used until then.</span>
        </button>)}
  </div>;
}

export function WelcomeCard() {
  const { s, set } = useStore();
  const welcome = s.settings.welcome;
  if (!s.user || s.user.role !== "student" || !welcomeHasContent(welcome)) return null;
  if (!welcomeExpanded(welcome, s.welcomeDismissedFor))
    return <button type="button" className="welcome-bar"
      aria-label="Open welcome message from Sam"
      onClick={() => set(x => ({ ...x, welcomeDismissedFor: "" }))}>
      <span className="welcome-bar-icon" aria-hidden="true"><IconPlay size={20} /></span>
      <span className="grow"><strong>Welcome message from Sam</strong>
        {welcome.videoId.trim() && <> · watch the video</>}</span>
      <IconChevronRight size={18} />
    </button>;
  return <WelcomeMessageView welcome={welcome}
    firstName={s.user.name.split(" ")[0]}
    price={naira(s.settings.prices.resources)}
    onDismiss={() => set(x => ({ ...x, welcomeDismissedFor: welcome.updatedAt }))} />;
}

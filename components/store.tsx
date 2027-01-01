"use client";
// App store. Two modes, same State shape (lib/state.ts):
//  * DEMO (no Supabase env): localStorage + labelled example seeds, for
//    Sam to click through before/without live accounts. NOT security.
//  * PRODUCTION (NEXT_PUBLIC_SUPABASE_URL + ANON_KEY set): real Supabase
//    Auth session, state hydrated from Postgres, every set() diffed and
//    written back via lib/prod.ts. RLS is the security boundary; demo
//    shortcuts and example data never appear.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
// NOTE: lib/seed (demo lessons incl. full written bodies) is loaded
// with a dynamic import in DEMO mode only, so lesson content never
// ships in the production bundle a logged-out visitor downloads
// (free-course gate, Sam 2026-12-26).
import type { Onboarding } from "@/lib/features";
import type { Announcement, Coupon, CrmStudent, DemoEvent, EventType,
  OrderBump, ReferralReward } from "@/lib/owner";
import { DEFAULT_WELCOME, type WelcomeSettings } from "@/lib/welcome";
import type { Submission } from "@/lib/seed";
import type { State, DemoUser, Purchase, Booking, Certificate } from "@/lib/state";
export type { State, DemoUser, Purchase, Booking, Certificate,
  Submission, Onboarding, Announcement, Coupon, CrmStudent, DemoEvent, WelcomeSettings };
import { PRICES, DEMO_MODE } from "@/lib/config";
import { supabaseConfigured, browserRest, freshSession, sessionFromHash } from "@/lib/supabase";
import { hydrate, syncDiff } from "@/lib/prod";
import { loadPersonalisation, savePersonalisation, applyPersonalisation,
  type Personalisation } from "@/lib/personalisation";

export const PRODUCTION = supabaseConfigured() && !DEMO_MODE;
const demoInitialFrom = (seed: typeof import("@/lib/seed")): State => ({
  user:null, onboarding:null, started:[], notes:{}, playback:{}, lastLesson:"", lowData:false, partProgress:{},
  submissions:seed.SEED_SUBMISSIONS, certificate:null,
  access:{resources:false,cohort:false,private:false}, completed:[],
  lessons:seed.SEED_LESSONS, resources:seed.SEED_RESOURCES,
  resourceCatalog:seed.SEED_RESOURCES.map(r=>({id:r.id,lessonSlug:r.lessonSlug,kind:r.kind,title:r.title})), posts:seed.SEED_POSTS, comments:seed.SEED_COMMENTS,
  purchases:[], bookings:[],
  students:seed.SEED_STUDENTS, announcements:seed.SEED_ANNOUNCEMENTS, dismissedAnnouncements:[],
  coupons:seed.SEED_COUPONS, events:seed.SEED_EVENTS, referralCode:"", referredBy:"",
  welcomeDismissedFor:"",
  settings:{ prices:{...PRICES}, cohortStart:"", cohortEnd:"", highlevelLocationId:"",
    highlevelConnected:false,
    orderBump:{ enabled:true, price:20000,
      headline:"Add a cohort seat now — one month learning with Sam, weekly teaching" },
    referralReward:{ enabled:false, note:"" },
    welcome:{ ...DEFAULT_WELCOME } },
});
// Production starts EMPTY (no examples); hydrate() fills real data.
const prodInitial: State = {
  user:null, onboarding:null, started:[], notes:{}, playback:{}, lastLesson:"", lowData:false, partProgress:{},
  submissions:[], certificate:null,
  access:{resources:false,cohort:false,private:false}, completed:[],
  lessons:[], resources:[], resourceCatalog:[], posts:[], comments:[],
  purchases:[], bookings:[], students:[], announcements:[],
  dismissedAnnouncements:[], coupons:[], events:[], referralCode:"", referredBy:"",
  welcomeDismissedFor:"",
  settings:{ prices:{...PRICES}, cohortStart:"", cohortEnd:"", highlevelLocationId:"",
    highlevelConnected:false,
    orderBump:{ enabled:false, price:0, headline:"" },
    referralReward:{ enabled:false, note:"" },
    welcome:{ ...DEFAULT_WELCOME } },
};
// Both modes start from the empty shape; demo fills seeds after mount.
const initial = prodInitial;
const KEY="ai-creator-hub-demo-v1";
interface Ctx { s:State; set:(fn:(s:State)=>State)=>void; ready:boolean;
  refresh:()=>Promise<void> }
const StoreCtx = createContext<Ctx>({s:initial,set:()=>{},ready:false,refresh:async()=>{}});
export const useStore = ()=>useContext(StoreCtx);

export function StoreProvider({children}:{children:React.ReactNode}){
  const [s,setS]=useState<State>(initial); const [ready,setReady]=useState(false);
  const stateRef=useRef(s); stateRef.current=s;
  const syncedRef=useRef<State|null>(null); // last state known in the DB
  const timerRef=useRef<any>(null);

  const refresh=useCallback(async()=>{
    if(!PRODUCTION) return;
    // Belt-and-braces auto-drop: flip any due scheduled lessons
    // server-side before hydrating (pg_cron is the primary timer).
    await fetch("/api/lessons/publish-due",{method:"POST"}).catch(()=>{});
    const session=sessionFromHash() || await freshSession();
    const next=await hydrate(browserRest(), prodInitial,
      session ? {id:session.user.id,email:session.user.email,
        name:session.user.name,avatarUrl:session.user.avatarUrl} : null);
    syncedRef.current=next; setS(next); setReady(true);
  },[]);

  // Fresh access grants on return to the tab (e.g. after paying in
  // another tab): never show stale locked state.
  useEffect(()=>{
    if(!PRODUCTION) return;
    const onFocus=()=>{ if(document.visibilityState==="visible") refresh().catch(()=>{}); };
    window.addEventListener("focus",onFocus);
    document.addEventListener("visibilitychange",onFocus);
    return ()=>{ window.removeEventListener("focus",onFocus);
      document.removeEventListener("visibilitychange",onFocus); };
  },[refresh]);
  useEffect(()=>{
    if(PRODUCTION){ refresh().catch(()=>setReady(true)); return; }
    let live=true;
    import("@/lib/seed").then(seed=>{
      if(!live) return;
      const demoInitial=demoInitialFrom(seed);
    try{ const raw=localStorage.getItem(KEY); if(raw){ const saved=JSON.parse(raw);
      const p=saved?.settings?.prices;
      if(p && p.resources===5000 && p.cohort===50000 && p.private===30000)
        saved.settings={...saved.settings,prices:{...PRICES}};
      if(saved && !("onboarding" in saved))
        saved.onboarding={goal:"",level:"",weeklyTime:"",done:false,skipped:true};
      if(saved && !saved.students) saved.students=seed.SEED_STUDENTS;
      if(saved && !saved.announcements) saved.announcements=seed.SEED_ANNOUNCEMENTS;
      if(saved && !saved.coupons) saved.coupons=seed.SEED_COUPONS;
      if(saved && !saved.events) saved.events=seed.SEED_EVENTS;
      if(saved?.settings && !saved.settings.orderBump)
        saved.settings={...saved.settings,orderBump:demoInitial.settings.orderBump,
          referralReward:demoInitial.settings.referralReward};
      if(saved?.settings && !saved.settings.welcome)
        saved.settings={...saved.settings,welcome:{...DEFAULT_WELCOME}};
      setS({...demoInitial,...saved,
        settings:{...demoInitial.settings,...(saved.settings||{})}});
      } else setS(demoInitial); }catch{ setS(demoInitial); }
    setReady(true);
    }).catch(()=>{ if(live) setReady(true); });
    return ()=>{ live=false; };
  },[refresh]);

  // Theme + accent: profile choice wins once loaded; before that (and
  // logged out) the localStorage choice the inline head script applied.
  // System theme live-updates when the phone's dark mode flips.
  const prefRef=useRef<Personalisation>({theme:"system",accent:"brown"});
  useEffect(()=>{
    const local=loadPersonalisation();
    const pref:Personalisation={
      theme:s.user?.theme||local.theme, accent:s.user?.accent||local.accent};
    prefRef.current=pref; applyPersonalisation(pref); savePersonalisation(pref);
  },[s.user?.theme,s.user?.accent]);
  useEffect(()=>{
    const mq=window.matchMedia("(prefers-color-scheme: dark)");
    const onChange=()=>{ if(prefRef.current.theme==="system")
      applyPersonalisation(prefRef.current); };
    mq.addEventListener?.("change",onChange);
    return ()=>mq.removeEventListener?.("change",onChange);
  },[]);
  useEffect(()=>{ if(ready && !PRODUCTION)
    try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch{} },[s,ready]);

  const set=useCallback((fn:(s:State)=>State)=>{
    setS(prev=>{
      const next=fn(prev);
      if(PRODUCTION && syncedRef.current){
        // Coalesce rapid edits (typing in admin fields) into one diff
        // from the last DB-known state.
        clearTimeout(timerRef.current);
        timerRef.current=setTimeout(()=>{
          const from=syncedRef.current!, to=stateRef.current;
          syncedRef.current=to;
          syncDiff(browserRest(),from,to).catch(e=>console.warn("sync",e));
        },400);
      }
      return next;
    });
  },[]);
  return <StoreCtx.Provider value={{s,set,ready,refresh}}>{children}</StoreCtx.Provider>;
}
export const uid = ()=> (typeof crypto!=="undefined" && crypto.randomUUID)
  ? crypto.randomUUID() : Math.random().toString(36).slice(2,10);
export function recordEvent(s:State, type:EventType, extra:Partial<DemoEvent>={}):State{
  const ev:DemoEvent={ id:uid(), type, at:new Date().toISOString(), ...extra };
  return { ...s, events:[...s.events,ev].slice(-600) };
}
export { DEMO_MODE };

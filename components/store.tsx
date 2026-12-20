"use client";
// DEMO MODE STORE — localStorage only. This is for Sam to click through the
// full platform before accounts/keys exist. It is NOT production security:
// real login, access control and payments run on Supabase + Paystack
// (see supabase/schema.sql and app/api/*). Never ship demo auth as real auth.
import React, { createContext, useContext, useEffect, useState } from "react";
import { SEED_LESSONS, SEED_RESOURCES, SEED_POSTS, SEED_COMMENTS, SEED_SUBMISSIONS,
  SEED_STUDENTS, SEED_ANNOUNCEMENTS, SEED_COUPONS, SEED_EVENTS,
  Lesson, Resource, Post, Comment, Submission } from "@/lib/seed";
import type { Onboarding } from "@/lib/features";
import type { Announcement, Coupon, CrmStudent, DemoEvent, EventType,
  OrderBump, ReferralReward } from "@/lib/owner";
import { DEFAULT_WELCOME, type WelcomeSettings } from "@/lib/welcome";
export type { Submission, Onboarding, Announcement, Coupon, CrmStudent, DemoEvent, WelcomeSettings };
import { PRICES, ProductId } from "@/lib/config";

export interface DemoUser { name:string; email:string; role:"student"|"admin" }
export interface Purchase { id:string; product:ProductId; amount:number; date:string;
  reference:string; couponCode?:string; orderBump?:boolean }
export interface Booking { id:string; type:"cohort"|"private"; date:string; note:string; status:string }
export interface Certificate { id:string; name:string; issuedAt:string }
interface State {
  user: DemoUser|null;
  onboarding: Onboarding|null;
  started: string[];
  notes: Record<string,string>;
  playback: Record<string,{seconds:number; manualNote:string; updatedAt:string}>;
  lastLesson: string; lowData: boolean;
  submissions: Submission[];
  certificate: Certificate|null;
  access: Record<ProductId, boolean>;
  completed: string[];
  lessons: Lesson[]; resources: Resource[];
  posts: Post[]; comments: Comment[];
  purchases: Purchase[]; bookings: Booking[];
  students: CrmStudent[];
  announcements: Announcement[];
  dismissedAnnouncements: string[];
  coupons: Coupon[];
  events: DemoEvent[];
  referralCode: string;
  referredBy: string;
  // Welcome-message dismissal: the updatedAt stamp of the version this
  // student collapsed ("" = expanded). Production: profiles column.
  welcomeDismissedFor: string;
  settings: { prices: typeof PRICES; cohortStart:string; cohortEnd:string;
    highlevelLocationId:string; highlevelConnected:boolean;
    orderBump: OrderBump; referralReward: ReferralReward;
    welcome: WelcomeSettings };
}
const initial: State = {
  user:null, onboarding:null, started:[], notes:{}, playback:{}, lastLesson:"", lowData:false,
  submissions:SEED_SUBMISSIONS, certificate:null,
  access:{resources:false,cohort:false,private:false}, completed:[],
  lessons:SEED_LESSONS, resources:SEED_RESOURCES, posts:SEED_POSTS, comments:SEED_COMMENTS,
  purchases:[], bookings:[],
  students:SEED_STUDENTS, announcements:SEED_ANNOUNCEMENTS, dismissedAnnouncements:[],
  coupons:SEED_COUPONS, events:SEED_EVENTS, referralCode:"", referredBy:"",
  welcomeDismissedFor:"",
  settings:{ prices:{...PRICES}, cohortStart:"", cohortEnd:"", highlevelLocationId:"",
    highlevelConnected:false,
    // EXAMPLE order-bump price so Sam can see/test the flow — not his
    // decision. Editable/disable-able in Admin -> Coupons before launch.
    orderBump:{ enabled:true, price:20000,
      headline:"Add a cohort seat now — one month learning with Sam, weekly teaching" },
    // Referral reward OFF by default: tracking only, nothing promised.
    referralReward:{ enabled:false, note:"" },
    // Welcome message: draft text, no video yet (text only until Sam
    // adds one in Admin → Settings).
    welcome:{ ...DEFAULT_WELCOME } },
};
const KEY="ai-creator-hub-demo-v1";
interface Ctx { s:State; set:(fn:(s:State)=>State)=>void; ready:boolean }
const StoreCtx = createContext<Ctx>({s:initial,set:()=>{},ready:false});
export const useStore = ()=>useContext(StoreCtx);
export function StoreProvider({children}:{children:React.ReactNode}){
  const [s,setS]=useState<State>(initial); const [ready,setReady]=useState(false);
  useEffect(()=>{ try{ const raw=localStorage.getItem(KEY); if(raw){ const saved=JSON.parse(raw);
    const p=saved?.settings?.prices;
    if(p && p.resources===5000 && p.cohort===50000 && p.private===30000)
      saved.settings={...saved.settings,prices:{...PRICES}};
    if(saved && !("onboarding" in saved))
      saved.onboarding={goal:"",level:"",weeklyTime:"",done:false,skipped:true};
    // Owner tools added 2026-12-20: backfill seeds/settings for older saves.
    if(saved && !saved.students) saved.students=SEED_STUDENTS;
    if(saved && !saved.announcements) saved.announcements=SEED_ANNOUNCEMENTS;
    if(saved && !saved.coupons) saved.coupons=SEED_COUPONS;
    if(saved && !saved.events) saved.events=SEED_EVENTS;
    if(saved?.settings && !saved.settings.orderBump)
      saved.settings={...saved.settings,orderBump:initial.settings.orderBump,
        referralReward:initial.settings.referralReward};
    // Welcome message added 2026-12-20: backfill for older saves.
    if(saved?.settings && !saved.settings.welcome)
      saved.settings={...saved.settings,welcome:{...DEFAULT_WELCOME}};
    setS({...initial,...saved,
      settings:{...initial.settings,...(saved.settings||{})}}); } }catch{} setReady(true); },[]);
  useEffect(()=>{ if(ready) try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch{} },[s,ready]);
  const set=(fn:(s:State)=>State)=>setS(prev=>fn(prev));
  return <StoreCtx.Provider value={{s,set,ready}}>{children}</StoreCtx.Provider>;
}
export const uid = ()=>Math.random().toString(36).slice(2,10);
// Record a first-party funnel event in demo state (capped). Production:
// insert into public.events (see schema) — no third-party analytics.
export function recordEvent(s:State, type:EventType, extra:Partial<DemoEvent>={}):State{
  const ev:DemoEvent={ id:uid(), type, at:new Date().toISOString(), ...extra };
  return { ...s, events:[...s.events,ev].slice(-600) };
}

// Sam's prices, chosen 2026-12-20. Amounts are in Nigerian naira (₦).
// Editable in Admin → Settings; these are the defaults.
export const PRICES = {
  resources: 1500,   // Resources + Community unlock
  cohort: 25000,     // 1-month cohort — Sam teaches weekly
  private: 65000,    // Private 1-on-1 class
};
export const PRODUCTS = {
  resources: { id:"resources", name:"Resources + Community", tag:"paid-resources",
    blurb:"Every prompt pack and guide for all 9 lessons, plus full access to the student community." },
  cohort: { id:"cohort", name:"1-Month Cohort / Challenge", tag:"cohort-interest",
    blurb:"Learn with a group for one month, with weekly teaching sessions with Sam, weekly tasks and feedback on your videos." },
  private: { id:"private", name:"Private 1-on-1 Lesson", tag:"private-interest",
    blurb:"One full session with Sam, focused on your own videos, your questions and your next steps." },
} as const;
export type ProductId = keyof typeof PRODUCTS;
export const naira = (n:number) => "₦" + n.toLocaleString("en-NG");
import { PUBLIC } from "./public-config.ts";
export const DEMO_MODE = !(PUBLIC.supabaseUrl && PUBLIC.supabaseAnonKey) || process.env.NEXT_PUBLIC_DEMO_MODE === "1";

import crypto from "crypto";
import { PRICES, PRODUCTS, ProductId } from "@/lib/config";
import { dbInsert, dbSelect, dbConfigured } from "./db";
const dbSelectSafe=(t:string,q:string)=>dbSelect(t,q).catch(()=>[]);
import { syncToHighLevel } from "./highlevel";
import { sendSystemEmail } from "./email";

export const paystackConfigured = () => Boolean(process.env.PAYSTACK_SECRET_KEY);
// Server-side price check: never trust an amount sent by the browser.
// TODO before launch: read prices from the settings table instead of config.
export const priceKobo = (p:ProductId) => PRICES[p] * 100;

export function verifyPaystackSignature(rawBody:string, signature:string|null){
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if(!secret || !signature) return false;
  const hash = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature));
}

// Grant access exactly once per payment reference (idempotent): the
// payments.reference unique constraint + access_grants unique constraint
// make webhook retries and double-clicks safe.
export async function grantAccess(opts:{reference:string;email:string;product:ProductId;
    amountKobo:number;userId?:string;name?:string;raw?:unknown;
    couponCode?:string;discountKobo?:number}){
  if(!dbConfigured()) return { skipped:true, reason:"Database not configured (demo mode)" };
  await dbInsert("payments", {
    reference:opts.reference, user_id:opts.userId||null, email:opts.email,
    product:opts.product, amount_kobo:opts.amountKobo, status:"success", raw:opts.raw||null,
    coupon_code:opts.couponCode||null, discount_kobo:opts.discountKobo||0,
  }, "reference");
  if(opts.couponCode){
    // Record coupon usage exactly once per payment reference.
    const rows=await dbSelectSafe("coupons",`code=eq.${encodeURIComponent(opts.couponCode)}&select=id`);
    if(rows?.[0]) await dbInsert("coupon_redemptions", {
      coupon_id:rows[0].id, reference:opts.reference, user_id:opts.userId||null,
      email:opts.email, product:opts.product, discount_kobo:opts.discountKobo||0,
    }, "reference").catch(()=>{});
  }
  // First-party funnel event (own database, no third-party analytics).
  await dbInsert("events", { type:"purchase", product:opts.product,
    user_id:opts.userId||null }).catch(()=>{});
  if(opts.userId){
    await dbInsert("access_grants", { user_id:opts.userId, product:opts.product }, "user_id,product");
    if(opts.product==="cohort")
      await dbInsert("cohort_members", { user_id:opts.userId })
        .catch(()=>{});
  }
  await syncToHighLevel({ name:opts.name||opts.email, email:opts.email, tag:PRODUCTS[opts.product].tag }).catch(()=>{});
  await sendSystemEmail({ to:opts.email, subject:`Welcome — ${PRODUCTS[opts.product].name} unlocked`,
    html:`<p>Payment confirmed. <strong>${PRODUCTS[opts.product].name}</strong> is now unlocked on your AI Creator Hub account.</p>` }).catch(()=>{});
  return { skipped:false };
}

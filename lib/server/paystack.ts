import crypto from "crypto";
import { PRICES, PRODUCTS, ProductId } from "@/lib/config";
import { dbInsert, dbSelect, dbConfigured } from "./db";
const dbSelectSafe=(t:string,q:string)=>dbSelect(t,q).catch(()=>[]);
import { syncToHighLevel } from "./highlevel";
import { sendSystemEmail } from "./email";
import { grantTargets } from "@/lib/payment-access";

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
  const prior = await dbSelectSafe("payments",
    `reference=eq.${encodeURIComponent(opts.reference)}&select=status,raw`);
  const alreadyProcessed = prior?.[0]?.status === "success" && !!prior?.[0]?.raw;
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
  // Identity: account that started checkout (metadata user_id) is the
  // primary grant. Safety net: if Paystack's customer email belongs to
  // a different existing account, grant that account too, so a checkout
  // email mismatch can never strand a paying student (2026-12-25).
  const accountRows = opts.userId
    ? await dbSelectSafe("profiles", `id=eq.${opts.userId}&select=id,email,name`) : [];
  const account = accountRows?.[0];
  const checkoutEmail = (opts.email || "").trim().toLowerCase();
  const emailRows = checkoutEmail
    ? await dbSelectSafe("profiles",
        `email=ilike.${encodeURIComponent(checkoutEmail)}&select=id,email,name`) : [];
  const emailAccount = emailRows?.[0];
  const { userIds, dualGrant } = grantTargets({
    userId: opts.userId, accountEmail: account?.email,
    checkoutEmail, emailAccountId: emailAccount?.id });
  if (dualGrant) console.warn(
    `[payment] dual grant reference=${opts.reference} product=${opts.product} ` +
    `account=${account?.email || opts.userId} checkoutEmail=${checkoutEmail}`);
  // Idempotent side effects: only first successful processing logs the
  // funnel event / sends mail; grants are upserts and always ensured.
  for (const uid of userIds) {
    await dbInsert("access_grants", { user_id: uid, product: opts.product }, "user_id,product");
    if (opts.product === "cohort")
      await dbInsert("cohort_members", { user_id: uid }).catch(() => {});
  }
  if (!alreadyProcessed) {
    await dbInsert("events", { type: "purchase", product: opts.product,
      user_id: opts.userId || null }).catch(() => {});
    // HighLevel + welcome mail follow the ACCOUNT email, not whatever
    // was typed on Paystack's page; dual-grant account gets tagged too.
    const tag = PRODUCTS[opts.product].tag;
    const primaryEmail = account?.email || checkoutEmail;
    await syncToHighLevel({ name: account?.name || opts.name || primaryEmail,
      email: primaryEmail, tag }).catch(() => {});
    if (dualGrant && emailAccount?.email)
      await syncToHighLevel({ name: emailAccount.name || emailAccount.email,
        email: emailAccount.email, tag }).catch(() => {});
    await sendSystemEmail({ to: primaryEmail,
      subject: `Welcome — ${PRODUCTS[opts.product].name} unlocked`,
      html: `<p>Payment confirmed. <strong>${PRODUCTS[opts.product].name}</strong> is now unlocked on your AI Creator Hub account.</p>` }).catch(() => {});
  }
  return { skipped:false };
}

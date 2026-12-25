import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS, ProductId } from "@/lib/config";
import { paystackConfigured } from "@/lib/server/paystack";
import { resolveAmount } from "@/lib/server/checkout";
import { dbConfigured, dbInsert, dbSelect } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { checkoutEmail } from "@/lib/payment-access";
import { PUBLIC } from "../../../../lib/public-config";
// Start a Paystack checkout. Amount is decided on the server, never by the browser.
export async function POST(req:NextRequest){
  if(!paystackConfigured())
    return NextResponse.json({error:"Payments not configured yet (demo mode). Add PAYSTACK_SECRET_KEY."},{status:501});
  const user = await requireUser(req);
  if(!user) return NextResponse.json(
    {error:"Please log in first, then try checkout again."},{status:401});
  const { product, couponCode, bump } = await req.json().catch(()=>({}));
  // Any email in the request body is ignored on purpose.
  if(!(product in PRODUCTS))
    return NextResponse.json({error:"a valid product is required"},{status:400});
  const email = checkoutEmail(user.email), userId = user.id;
  let name = "";
  if (dbConfigured()) {
    const rows = await dbSelect("profiles",
      `id=eq.${userId}&select=name`).catch(()=>[]);
    name = rows?.[0]?.name || "";
  }
  // Amount decided here: list price, coupon and order bump all validated
  // against the database. Any amount sent by the browser is ignored.
  const resolved = await resolveAmount(product as ProductId, { couponCode, bump: !!bump });
  if ("error" in resolved) return NextResponse.json({ error: resolved.error }, { status: 400 });
  const reference = `ACH-${product}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  if (dbConfigured()) await dbInsert("payments", {
    reference, user_id: userId || null, email, product,
    amount_kobo: resolved.amountKobo, status: "pending",
    coupon_code: resolved.couponCode || null, discount_kobo: resolved.discountKobo,
  }, "reference").catch(() => {});
  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method:"POST",
    headers:{ Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type":"application/json" },
    body: JSON.stringify({ email, amount:resolved.amountKobo, reference, currency:"NGN",
      callback_url:`${PUBLIC.siteUrl}/payment-success?product=${product}`,
      metadata:{ product, userId:userId||null, name:name||"", couponCode:resolved.couponCode||"", bump:!!resolved.orderBump } }),
  });
  const data = await res.json();
  if(!data.status) return NextResponse.json({error:data.message||"Paystack error"},{status:502});
  return NextResponse.json({ authorizationUrl:data.data.authorization_url, reference });
}

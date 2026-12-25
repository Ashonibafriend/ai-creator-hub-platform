import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS, ProductId } from "@/lib/config";
import { expectedAmountKobo } from "@/lib/server/checkout";
import { isOurReference } from "@/lib/payment-access";
import { paystackConfigured, grantAccess } from "@/lib/server/paystack";
// Verify a payment with Paystack directly (used after checkout redirect).
// The webhook is the source of truth; this is a fast path for the student.
export async function GET(req:NextRequest){
  if(!paystackConfigured())
    return NextResponse.json({error:"Payments not configured yet (demo mode)."},{status:501});
  const reference = req.nextUrl.searchParams.get("reference");
  if(!reference) return NextResponse.json({error:"reference required"},{status:400});
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers:{ Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  });
  const data = await res.json();
  const tx = data?.data;
  if(!data.status || tx?.status!=="success")
    return NextResponse.json({verified:false},{status:200});
  const product = tx.metadata?.product as ProductId;
  if(!(product in PRODUCTS) || tx.currency!=="NGN" || !isOurReference(reference, product))
    return NextResponse.json({verified:false,error:"Amount/product mismatch"},{status:400});
  const expected = await expectedAmountKobo(reference, product, tx.amount);
  if(!expected.ok || !expected.found)
    return NextResponse.json({verified:false,error:"Amount/product mismatch"},{status:400});
  await grantAccess({ reference, email:tx.customer.email, product, amountKobo:tx.amount,
    userId:tx.metadata?.userId||undefined, name:tx.metadata?.name, raw:tx,
    couponCode:expected.couponCode, discountKobo:expected.discountKobo });
  return NextResponse.json({verified:true,product});
}

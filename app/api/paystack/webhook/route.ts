import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS, ProductId } from "@/lib/config";
import { expectedAmountKobo } from "@/lib/server/checkout";
import { isOurReference } from "@/lib/payment-access";
import { verifyPaystackSignature, grantAccess } from "@/lib/server/paystack";
// Paystack webhook — the source of truth for unlocking access.
// Set this URL in Paystack → Settings → API Keys & Webhooks:
//   https://YOUR-DOMAIN/api/paystack/webhook
export async function POST(req:NextRequest){
  const raw = await req.text();
  if(!verifyPaystackSignature(raw, req.headers.get("x-paystack-signature")))
    return NextResponse.json({error:"Invalid signature"},{status:401});
  const event = JSON.parse(raw);
  if(event.event==="charge.success"){
    const tx = event.data;
    const product = tx.metadata?.product as ProductId;
    if(product in PRODUCTS && tx.currency==="NGN" && isOurReference(tx.reference, product)){
      const expected = await expectedAmountKobo(tx.reference, product, tx.amount);
      if(expected.ok && expected.found) await grantAccess({ reference:tx.reference, email:tx.customer.email, product,
        amountKobo:tx.amount, userId:tx.metadata?.userId||undefined, name:tx.metadata?.name, raw:tx,
        couponCode:expected.couponCode, discountKobo:expected.discountKobo });
    }
  }
  return NextResponse.json({received:true});
}

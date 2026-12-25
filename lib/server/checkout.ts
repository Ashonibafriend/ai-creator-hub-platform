// Server-side checkout pricing. The browser NEVER decides the amount:
// base price, coupon discount and order-bump price are all read from the
// database here and re-checked when Paystack confirms payment.
import { PRICES, ProductId } from "@/lib/config";
import { Coupon, couponError, discountedPrice } from "@/lib/owner";
import { dbConfigured, dbSelect } from "./db";

export interface ResolvedAmount {
  amountKobo: number; couponCode?: string; discountKobo: number; orderBump?: boolean;
}
async function setting<T>(key: string): Promise<T | null> {
  if (!dbConfigured()) return null;
  const rows = await dbSelect("settings", `key=eq.${key}&select=value`).catch(() => []);
  return rows?.[0]?.value ?? null;
}
export async function resolveAmount(product: ProductId,
  opts: { couponCode?: string; bump?: boolean }): Promise<ResolvedAmount | { error: string }> {
  const prices = await setting<typeof PRICES>("prices");
  let price = prices?.[product] ?? PRICES[product];
  let orderBump = false;
  if (opts.bump) {
    if (product !== "cohort") return { error: "Order bump only applies to the cohort." };
    const bump = await setting<{ enabled: boolean; price: number }>("order_bump");
    if (!bump?.enabled) return { error: "The order-bump offer is not active." };
    price = bump.price; orderBump = true;
  }
  let discount = 0; let couponCode: string | undefined;
  if (opts.couponCode) {
    if (!dbConfigured())
      return { error: "Coupons need the live database connected before they can be checked." };
    const rows = await dbSelect("coupons",
      `code=eq.${encodeURIComponent(opts.couponCode.trim().toUpperCase())}&select=*`);
    const row = rows?.[0];
    // Usage is counted from redemptions (source of truth), not a counter
    // the browser could influence.
    const redemptions = row
      ? await dbSelect("coupon_redemptions", `coupon_id=eq.${row.id}&select=id`) : [];
    const coupon: Coupon | undefined = row && {
      id: row.id, code: row.code, kind: row.kind, value: row.value,
      product: row.product, expiresAt: row.expires_at || "",
      maxUses: row.max_uses || 0, used: redemptions.length, active: row.active,
    };
    const err = couponError(coupon, product);
    if (err) return { error: err };
    const total = discountedPrice(price, coupon!);
    discount = price - total; price = total; couponCode = coupon!.code;
  }
  return { amountKobo: price * 100, couponCode, discountKobo: discount * 100, orderBump };
}
// Expected amount for a confirmed payment: the pending row written at
// initialize time. Falls back to list price for payments started before
// coupons existed. Returns null when the amount does not match.
export async function expectedAmountKobo(reference: string, product: ProductId,
  txAmount: number): Promise<{ ok: boolean; found: boolean; couponCode?: string; discountKobo?: number }> {
  if (dbConfigured()) {
    const rows = await dbSelect("payments",
      `reference=eq.${encodeURIComponent(reference)}&select=amount_kobo,coupon_code,discount_kobo`)
      .catch(() => []);
    const row = rows?.[0];
    // >= not ===: Paystack may add its fee on top of the price
    // ("pass fee to customer"), so a confirmed tx can exceed the
    // expected amount. Underpayment is still rejected.
    if (row) return { ok: txAmount >= row.amount_kobo, found: true,
      couponCode: row.coupon_code || undefined, discountKobo: row.discount_kobo || 0 };
  }
  return { ok: txAmount >= PRICES[product] * 100, found: false };
}

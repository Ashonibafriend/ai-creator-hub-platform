// Payment identity rules (pure, unit-tested).
// Incident 2026-12-25: payment made while logged in as the lecturer,
// Paystack checkout email was a different student account; unlock went
// to the logged-in account only. These rules prevent a repeat:
//  1. Checkout email always comes from the verified session, never the
//     request body.
//  2. Access is granted by metadata user_id (the account that started
//     checkout), never keyed by checkout email alone.
//  3. Safety net: if the Paystack customer email belongs to a DIFFERENT
//     existing account, that account is granted too (verified payments
//     for our own references only — enforced by callers).
export function checkoutEmail(sessionEmail: string, _clientEmail?: unknown): string {
  return (sessionEmail || "").trim().toLowerCase();
}
export interface GrantTargets { userIds: string[]; dualGrant: boolean }
export function grantTargets(opts: {
  userId?: string | null; accountEmail?: string | null;
  checkoutEmail?: string | null; emailAccountId?: string | null;
}): GrantTargets {
  const ids: string[] = [];
  if (opts.userId) ids.push(opts.userId);
  const email = (opts.checkoutEmail || "").trim().toLowerCase();
  const account = (opts.accountEmail || "").trim().toLowerCase();
  let dualGrant = false;
  if (opts.emailAccountId && email && email !== account
      && !ids.includes(opts.emailAccountId)) {
    ids.push(opts.emailAccountId);
    dualGrant = true;
  }
  return { userIds: ids, dualGrant };
}
// Only references we minted at initialize time may trigger grants.
export function isOurReference(reference: string, product: string): boolean {
  return reference.startsWith(`ACH-${product}-`);
}

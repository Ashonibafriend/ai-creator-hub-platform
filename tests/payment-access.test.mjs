import { test } from "node:test";
import assert from "node:assert";
import { checkoutEmail, grantTargets, isOurReference } from "../lib/payment-access.ts";

test("checkout email always from session, client email ignored", () => {
  assert.equal(checkoutEmail("Student@Example.com", "attacker@x.com"),
    "student@example.com");
  assert.equal(checkoutEmail("a@b.com", undefined), "a@b.com");
});

test("grant by user_id despite checkout email mismatch (no second account)", () => {
  const r = grantTargets({ userId: "u1", accountEmail: "hi@hub.com",
    checkoutEmail: "other@gmail.com", emailAccountId: null });
  assert.deepEqual(r, { userIds: ["u1"], dualGrant: false });
});

test("dual-grant safety net: checkout email is a different account", () => {
  const r = grantTargets({ userId: "lecturer", accountEmail: "hi@hub.com",
    checkoutEmail: "ashonibafriend1@gmail.com", emailAccountId: "student" });
  assert.deepEqual(r, { userIds: ["lecturer", "student"], dualGrant: true });
});

test("same account email: single grant, idempotent targets", () => {
  const args = { userId: "u1", accountEmail: "a@b.com",
    checkoutEmail: "A@B.com", emailAccountId: "u1" };
  assert.deepEqual(grantTargets(args), { userIds: ["u1"], dualGrant: false });
  assert.deepEqual(grantTargets(args), grantTargets(args));
});

test("only our references trigger grants", () => {
  assert.equal(isOurReference("ACH-resources-123-abc", "resources"), true);
  assert.equal(isOurReference("ACH-cohort-123", "resources"), false);
  assert.equal(isOurReference("random-ref", "resources"), false);
});

"use client";
// Referrals (owner tool): TRACKING ONLY by default. Every student has a
// share link (?ref=CODE); signups through it are attributed here with
// paid conversions. No reward is promised anywhere unless Sam turns one
// on below and writes what it is.
import { AdminShell } from "@/components/admin";
import { useStore } from "@/components/store";
import { naira } from "@/lib/config";
import { IconShare } from "@/components/icons";

export default function AdminReferrals() {
  const { s, set } = useStore();
  const reward = s.settings.referralReward;
  const byCode = new Map<string, { name: string; email: string; signups: number;
    paid: number; revenue: number }>();
  for (const st of s.students) {
    if (!st.referredBy) continue;
    const referrer = s.students.find(x => x.referralCode === st.referredBy);
    const row = byCode.get(st.referredBy) || {
      name: referrer ? referrer.name : "Unknown code", email: referrer?.email || "",
      signups: 0, paid: 0, revenue: 0 };
    row.signups += 1;
    if (st.products.length > 0) row.paid += 1;
    row.revenue += st.purchases.reduce((a, p) => a + p.amount, 0);
    byCode.set(st.referredBy, row);
  }
  const rows = [...byCode.entries()].sort((a, b) => b[1].signups - a[1].signups);
  const totalSignups = rows.reduce((a, [, r]) => a + r.signups, 0);
  const totalPaid = rows.reduce((a, [, r]) => a + r.paid, 0);

  return <AdminShell title="Referrals">
    <p className="lead"><IconShare size={18} /> Every student gets a share link on their
      dashboard and profile. When a friend signs up through it, you see it here —
      including whether they went on to pay. Tracking costs nothing.</p>
    <div className="kpi-grid">
      <div className="kpi"><div className="num">{totalSignups}</div>
        <div className="label">Referred signups</div></div>
      <div className="kpi"><div className="num">{totalPaid}</div>
        <div className="label">Referred students who paid</div></div>
      <div className="kpi"><div className="num">
        {totalSignups ? Math.round(totalPaid / totalSignups * 100) : 0}%</div>
        <div className="label">Referred → paid conversion</div></div>
    </div>
    {rows.length === 0
      ? <div className="empty"><p><strong>No referred signups yet.</strong></p>
          <p>When a student shares their link and a friend joins, it appears here.</p></div>
      : <div className="table-wrap"><table>
        <thead><tr><th>Referrer</th><th>Code</th><th>Signups</th><th>Paid</th><th>Their purchases</th></tr></thead>
        <tbody>{rows.map(([code, r]) => <tr key={code}>
          <td><strong>{r.name}</strong>{r.email && <><br /><span className="small muted">{r.email}</span></>}</td>
          <td>{code}</td><td>{r.signups}</td><td>{r.paid}</td><td>{naira(r.revenue)}</td>
        </tr>)}</tbody>
      </table></div>}
    <p className="small muted">Example students are included so you can see how the report
      reads. Live attribution is stored on each student&apos;s profile at signup.</p>

    <div className="card" style={{ marginTop: 28 }}>
      <h3>Referral reward</h3>
      <p><strong>Off by default — tracking only.</strong> Students are promised nothing.
        If you later want to reward referrals (for example free resources for bringing
        3 paying friends), switch it on and write exactly what the reward is.
        Only promise what you will honour.</p>
      <label className="toggle-row">
        <input type="checkbox" checked={reward.enabled}
          onChange={e => set(x => ({ ...x, settings: { ...x.settings,
            referralReward: { ...x.settings.referralReward, enabled: e.target.checked } } }))} />
        Offer a referral reward
      </label>
      {reward.enabled && <>
        <label htmlFor="reward-note">Reward wording shown to students</label>
        <input id="reward-note" value={reward.note}
          placeholder="e.g. bring 3 friends who unlock Resources and get the cohort at half price"
          onChange={e => set(x => ({ ...x, settings: { ...x.settings,
            referralReward: { ...x.settings.referralReward, note: e.target.value } } }))} />
        <p className="field-hint">This exact wording appears on the student referral card.
          Payouts/rewards are handled by you manually — use the CRM grant button.</p>
      </>}
    </div>
  </AdminShell>;
}

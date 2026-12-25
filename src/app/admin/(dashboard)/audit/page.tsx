import { requireAdmin } from "@/lib/security/dal";
import { getAuditLog } from "@/lib/admin/queries";

export default async function AuditPage() {
  await requireAdmin();
  const log = await getAuditLog();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Audit log</h1>
        <p className="mt-1 text-sm text-ink/60">
          Append-only (no UPDATE or DELETE for any application role in production). Entries never
          contain personal data - IP addresses are stored as daily-rotating hashes.
        </p>
      </div>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-brand-50 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50/60 font-semibold text-brand-900">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Diff</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-50/60">
            {log.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-ink/60">
                  {e.ts.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{e.actor}</td>
                <td className="px-4 py-3 font-semibold text-brand-900">{e.action}</td>
                <td className="px-4 py-3 text-xs">
                  {e.entity}
                  {e.entityId ? `:${e.entityId.slice(0, 10)}` : ""}
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-xs text-ink/50">{e.diff ?? ""}</td>
              </tr>
            ))}
            {log.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink/50">
                  No entries yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

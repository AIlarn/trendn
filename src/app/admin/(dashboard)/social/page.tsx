import Image from "next/image";
import { requireAdmin } from "@/lib/security/dal";
import { getSocialQueue } from "@/lib/admin/queries";
import { approveSocialPostAction, cancelSocialPostAction } from "../../actions";

const LABEL: Record<string, string> = {
  QUEUED: "Queued (will publish at its slot)",
  NEEDS_APPROVAL: "Needs approval",
  PUBLISHING: "Publishing...",
  POSTED: "Posted",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export default async function SocialPage() {
  await requireAdmin();
  const queue = await getSocialQueue();
  const configured = Boolean(process.env.IG_USER_ID && process.env.IG_TOKEN);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Instagram queue</h1>
        <p className="mt-1 text-sm text-ink/60">
          The planner writes one post per day for the top trending product, disclosure first
          (&lsquo;Ad | Affiliate link in bio&rsquo;), under 600 characters.
        </p>
      </div>

      <p
        className={`rounded-xl p-4 text-sm font-semibold ${
          configured ? "bg-brand-50 text-brand-900" : "bg-tang-50 text-tang-600"
        }`}
      >
        {configured
          ? "Instagram integration: connected."
          : "Instagram integration: NOT configured (sandbox). Posts stop at the approval step - the publisher needs a real Instagram Content Publishing token (see ch. 12 of the blueprint)."}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {queue.length === 0 && (
          <p className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 text-sm text-ink/60">
            Nothing planned yet. Run the Social planner agent on the dashboard.
          </p>
        )}
        {queue.map((post) => (
          <article key={post.id} className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-5 shadow-card">
            <div className="flex items-start gap-4">
              <Image
                src={post.imageUrl}
                alt={post.altText}
                width={96}
                height={96}
                className="size-24 rounded-xl bg-brand-50 object-cover"
                unoptimized
              />
              <div className="min-w-0">
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-900">
                  {LABEL[post.status] ?? post.status}
                </span>
                <h2 className="mt-1 truncate font-bold text-brand-900">{post.product.title}</h2>
                <p className="mt-1 text-xs text-ink/50">
                  {post.scheduledFor.toLocaleString("en-IN")} · attempts {post.attempts}
                </p>
              </div>
            </div>
            <pre className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-brand-50/50 p-3 text-xs leading-5 text-ink/80">
              {post.caption}
            </pre>
            <p className="mt-2 text-xs text-brand-700">{(JSON.parse(post.hashtags) as string[]).join(" ")}</p>
            {post.error && <p className="mt-2 text-xs text-tang-600">{post.error}</p>}
            {(post.status === "NEEDS_APPROVAL" || post.status === "QUEUED" || post.status === "FAILED") && (
              <div className="mt-4 flex gap-3">
                {post.status !== "QUEUED" && (
                  <form action={approveSocialPostAction.bind(null, post.id)}>
                    <button
                      type="submit"
                      className="min-h-10 rounded-xl bg-tang-500 px-4 text-sm font-bold text-ink shadow-cta"
                    >
                      Approve
                    </button>
                  </form>
                )}
                <form action={cancelSocialPostAction.bind(null, post.id)}>
                  <button
                    type="submit"
                    className="min-h-10 rounded-xl border border-ink/20 px-4 text-sm font-bold text-ink"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

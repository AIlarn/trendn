import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-6xl font-extrabold text-brand-700">404</p>
      <h1 className="mt-4 text-2xl font-bold text-brand-900">That page does not exist</h1>
      <p className="mt-2 max-w-md text-ink/70">
        The link may be old, or the product may have been archived. Everything trending right now
        is on the home page.
      </p>
      <Link
        href="/"
        className="mt-6 min-h-12 rounded-2xl bg-tang-500 px-6 py-3 font-bold text-ink shadow-cta transition hover:bg-tang-600"
      >
        Back to trending
      </Link>
    </div>
  );
}

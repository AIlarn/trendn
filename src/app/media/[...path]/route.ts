// Media serving: /media/** is the ONE URL space for every image on the site.
//   1. Runtime uploads — admin image uploads live in the media_blobs table
//      (Vercel's lambda filesystem is read-only, so Postgres is the only
//      writable store). This route serves them.
//   2. Build-time images — media committed under public/media at build time.
//      On Vercel public/ is served by the edge before functions run, so the
//      static copy wins there; the fs fallback below keeps local dev (where
//      a route shadows public/) on the exact same file.
// Never indexed, long-cached (same policy as next.config.ts mediaCache),
// and every path segment is validated — no traversal, no arbitrary reads.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dbPublic } from "@/lib/db/public";

export const dynamic = "force-dynamic";

const CACHE = "public, max-age=86400, stale-while-revalidate=604800";

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await ctx.params;
  const rel = segments.join("/").toLowerCase();

  // File and directory names are [a-z0-9-] + one extension (uploads generate
  // hex names; repo media uses slugs like cat-home.webp). This blocks "..",
  // hidden files, nested extensions and arbitrary reads.
  if (
    rel.length > 200 ||
    !/^[a-z0-9-]+(?:\/[a-z0-9-]+)*\.(webp|png|jpe?g|avif|svg)$/.test(rel)
  ) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  // 1. Runtime upload (Postgres) — the only writable store on serverless.
  try {
    const blob = await dbPublic.mediaBlob.findUnique({
      where: { path: `/media/${rel}` },
      select: { contentType: true, bytes: true },
    });
    if (blob) {
      return new Response(new Uint8Array(blob.bytes), {
        headers: { "Content-Type": blob.contentType, "Cache-Control": CACHE },
      });
    }
  } catch {
    // DB hiccup must not break images that exist on disk — fall through.
  }

  // 2. Build-time media committed under public/media.
  try {
    const file = await readFile(path.join(process.cwd(), "public", "media", ...rel.split("/")));
    const type = TYPES[path.extname(rel)] ?? "application/octet-stream";
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": type, "Cache-Control": CACHE },
    });
  } catch {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
}
